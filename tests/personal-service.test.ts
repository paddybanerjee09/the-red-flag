import assert from "node:assert/strict";
import sharp from "sharp";
import { makeBatch, readManifest } from "../lib/photo/batch.ts";
import { isPoint, type PhotoSelection } from "../lib/photo/context.ts";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { PersonalBudget } from "../lib/photo/personal-budget.ts";
import { personalService, personalState, projectKey } from "../lib/photo/personal.ts";
import { landscape, quiz, region } from "./luna-fixtures.ts";
import { adults, batch, complete, eligibility, preflight, wrapped } from "./mock-photo.ts";
import { compactFixture } from "./compact-fixture.ts";
import { compactSchema, expandCompact } from "../lib/photo/compact.ts";

const origin = "http://127.0.0.1:4173";
const endpoint = origin + "/api/photo";
const testKey = "sk-" + "test-only".repeat(4);
const confirmation = "grant-only,permission,one-report";

function temporary(t: TestContext) {
  const dir = mkdtempSync(join(realpathSync.native(tmpdir()), "private-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("project key resolves a saved variable on demand, never a template or competing project", t => {
  const dir = temporary(t);
  const file = join(dir, ".env.local");
  writeFileSync(join(dir, ".env.example"), "OPENAI_API_KEY=" + testKey);
  assert.equal(projectKey(file), undefined);
  assert.equal(projectKey(file, testKey), testKey);
  for (const name of ["OPENAI_API_KEY", "openai_api_key"]) {
    writeFileSync(file, name + '="' + testKey + '"\n');
    assert.equal(projectKey(file), testKey);
    assert.equal(projectKey(file, testKey + "2"), undefined);
  }
  writeFileSync(file, "NEXT_PUBLIC_OPENAI_API_KEY=" + testKey);
  assert.equal(projectKey(file), undefined);
  writeFileSync(file, ("OPENAI_API_KEY=" + testKey + "\n").repeat(2));
  assert.equal(projectKey(file), undefined);
});

test("a legacy claim is debited once across competing launches without a code or a permanent lock", t => {
  const connections: PersonalBudget[] = [];
  // Node runs after-hooks in registration order. Release Windows handles before deleting the fixture.
  t.after(() => { for (const connection of connections) connection.close(); });
  const dir = temporary(t);
  const path = join(dir, "red-flag-personal");
  mkdirSync(path);
  writeFileSync(join(path, "claimed"), "");
  let first;
  try {
    first = personalState(dir);
  } catch (error) {
    if ((error as Error).message !== "Private state must be outside Git") throw error;
    t.skip("Set TMPDIR or TEMP to a directory outside Git");
    return;
  }
  connections.push(first);
  const second = personalState(dir);
  connections.push(second);
  assert.equal(existsSync(join(path, "owner-code.txt")), false);
  assert.equal(first.inspect().cycleMicros, 20_000);
  const now = Date.now();
  assert.equal(first.reserve("new", now, 120_000), null);
  assert.equal(second.reserve("new", now, 120_000), "unavailable");
  assert.equal(second.inspect().cycleMicros, 40_000);
  assert.ok(second.settle("new", now, 2000));
  assert.equal(first.settle("new", now, 0), false);
  assert.equal(first.inspect().cycleMicros, 22_000);
});

test("daily limits apply at dispatch, roll at midnight UTC and preserve debits across days", t => {
  const budget = new PersonalBudget(":memory:");
  t.after(() => budget.close());
  const before = Date.UTC(2026, 11, 26) - 1;
  for (let i = 0; i < 25; i++) assert.equal(budget.reserve(String(i), before, 120_000), null);
  assert.equal(budget.reserve("denied", before, 120_000), "daily");
  assert.equal(budget.inspect().cycleMicros, 500_000);
  assert.equal(budget.reserve("next", before + 1, 120_000), null);
  assert.equal(budget.settle("1", before + 2, 5000), true);
  assert.equal(budget.inspect().dailyMicros, 20_000);
  assert.equal(budget.inspect().cycleMicros, 505_000);
  assert.equal(budget.settle("2", before + 86_400_000, 1), false);
  assert.equal(budget.check(before), "unavailable");
});

test("the grant total outlives individual records and never resets automatically", t => {
  const budget = new PersonalBudget(":memory:");
  t.after(() => budget.close());
  const day = 86_400_000;
  for (let i = 0; i < 500; i++) assert.equal(budget.reserve(String(i), Math.floor(i / 25) * day, 120_000), null);
  assert.equal(budget.reserve("over", 60 * day, 120_000), "cycle");
  budget.sweep(60 * day);
  assert.equal(budget.inspect().runs, 0);
  assert.equal(budget.inspect().days, 0);
  assert.equal(budget.inspect().cycleMicros, 10_000_000);
  assert.equal(budget.check(365 * day), "cycle");
});

test("unverified usage keeps the hold and an overrun freezes further starts", t => {
  const budget = new PersonalBudget(":memory:");
  t.after(() => budget.close());
  assert.equal(budget.reserve("too-large", 1, 120001), "unavailable");
  assert.equal(budget.reserve("pending", 1, 120000), null);
  assert.equal(budget.reserve("over", 2, 120000), null);
  assert.equal(budget.settle("over", 3, "over-limit"), false);
  assert.equal(budget.inspect().cycleMicros, 40_000);
  assert.equal(budget.reserve("later", 4, 120000), "unavailable");
});

function fixture(beforeCount?: () => Promise<void>) {
  const calls: string[] = [];
  const contexts: unknown[] = [];
  const setup = { key: testKey, counted: 12345, fail: false, invalid: false, denial: 0, refused: false, incomplete: false };
  const options = {
    origin, key: () => setup.key,
    state: new PersonalBudget(":memory:"),
    send: async (url: string | URL | Request, init?: RequestInit) => {
      const path = new URL(String(url)).pathname;
      calls.push(path);
      if (setup.denial) return new Response("sensitive", { status: setup.denial });
      const body = JSON.parse(String(init?.body));
      assert.equal(JSON.stringify(body).includes("12345678"), false);
      contexts.push(JSON.parse(body.input[0].content[1].text));
      if (path.endsWith("input_tokens")) await beforeCount?.();
      if (path.endsWith("input_tokens")) return Response.json({ object: "response.input_tokens", input_tokens: setup.counted });
      if (setup.fail) throw Error("Lost response");
      const { photoCount } = JSON.parse(body.input[0].content[0].text);
      assert.deepEqual(body.text.format.schema, compactSchema(quiz, photoCount));
      const response = complete(compactFixture(photoCount));
      const refusal = { ...response.output[0], content: [{ type: "refusal", refusal: "private" }] };
      return Response.json({ ...response,
        ...(setup.invalid ? { output: [] } : {}),
        ...(setup.refused ? { output: [refusal] } : {}),
        ...(setup.incomplete ? { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } } : {}),
        model: "gpt-6-luna", service_tier: "default",
        usage: { input_tokens: 12345, output_tokens: 890, total_tokens: 13235 } });
    },
  };
  const { GET, POST, stop } = personalService(options);
  const status = () => GET(new Request(endpoint));
  const cookie = status().headers.get("set-cookie")!.split(";")[0];
  const post = (body: BodyInit, headers: Record<string, string>) => POST(new Request(endpoint, {
    method: "POST", headers: { origin, cookie, "sec-fetch-site": "same-origin", ...headers }, body,
  }));
  async function authorize(body: Blob, extra: Record<string, string> = {}, flag = confirmation) {
    const approval = await (await post(JSON.stringify(adults), eligibility)).json();
    const { runId, manifest } = await preflight(body);
    return post(JSON.stringify({ runId, manifest, ...extra }), {
      ...wrapped, "x-photo-request": "preflight", "content-type": "application/json",
      "x-photo-approval": approval.approval, "x-photo-personal": flag,
    });
  }
  async function upload(body: Blob) {
    const response = await authorize(body);
    assert.equal(response.status, 200);
    const { grant } = await response.json();
    return post(body, { ...wrapped, "x-photo-approval": grant });
  }
  return { options, calls, contexts, status, setup, post, authorize, upload, stop };
}

test("the private route requires loopback, a key, correct site and explicit declarations without owner codes", async () => {
  const { setup, status, options, calls, post, authorize } = fixture();
  assert.throws(() => personalService({ ...options, origin: "https://example.com" }));
  assert.throws(() => personalService({ ...options, origin: "http://0.0.0.0:4173" }));
  setup.key = "";
  assert.deepEqual(await status().json(), { vision: false, personal: "key" });
  assert.equal((await post(JSON.stringify(adults), eligibility)).status, 503);
  setup.key = testKey;
  assert.deepEqual(await status().json(), { vision: false, personal: "ready" });
  assert.equal((await post(JSON.stringify(adults), { ...eligibility, "sec-fetch-site": "same-site" })).status, 422);
  const body = await batch();
  assert.equal((await authorize(body, { token: "87654321" })).status, 422);
  assert.equal((await authorize(body, {}, "")).status, 422);
  assert.equal((await authorize(body)).status, 200);
  setup.key += "2";
  assert.deepEqual(await status().json(), { vision: false, personal: "unavailable" });
  assert.deepEqual(calls, []);
});

test("incompatible framing stops before counting and can be corrected locally", async () => {
  const { options, status, calls, upload } = fixture();
  const body = await batch();
  const failed = await upload(body);
  assert.equal(failed.status, 422);
  assert.deepEqual(await failed.json(), { state: "rejected", photo: 1, reason: "selection" });
  assert.equal(options.state.inspect().runs, 0);
  assert.deepEqual(calls, []);
  const result = await upload(await batch([landscape]));
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), expandCompact(compactFixture(), quiz, [landscape]));
  assert.deepEqual(calls, ["/v1/responses/input_tokens", "/v1/responses"]);
  assert.deepEqual(await status().json(), { vision: false, personal: "ready" });
  assert.equal((await upload(await batch([landscape]))).status, 200);
  assert.deepEqual(calls, ["/v1/responses/input_tokens", "/v1/responses", "/v1/responses/input_tokens", "/v1/responses"]);
  assert.equal(options.state.inspect().cycleMicros, 2 * 1989);
});

test("only group suggestions and manual selections send a bounded point to both SDK requests", async () => {
  const pixels = await sharp({ create: { width: 48, height: 24, channels: 3, background: "white" } }).png().toBuffer();
  const file = new File([new Uint8Array(pixels)], "sample.png", { type: "image/png" });
  const manual = { x: 0.125, y: 0.87654 };
  const cases: [PhotoSelection, object][] = [
    [{ frame: landscape, region }, {}],
    [{ frame: { ...landscape, faces: 6 }, region }, { subjectPoint: { xPercent: 25, yPercent: 50 } }],
    [{ frame: { ...landscape, faces: 0 }, region: null, point: manual }, { subjectPoint: { xPercent: 12.5, yPercent: 87.65 } }],
    [{ frame: landscape, region: null, point: { x: 0, y: 1 } }, { subjectPoint: { xPercent: 0, yPercent: 100 } }],
  ];
  for (const [selection, extra] of cases) {
    const { contexts, upload } = fixture();
    const result = await upload(await makeBatch(quiz, [selection], [file]));
    assert.equal(result.status, 200);
    const context = { photo: 1, framing: "landscape", brightness: "high", ...extra };
    assert.deepEqual(contexts, [context, context]);
  }
});

test("manual points stay attached to their image and cannot masquerade as suggestions", async () => {
  const point = { x: 0.4, y: 0.7 };
  const source = await preflight(await batch([landscape]));
  const entry = JSON.parse(source.manifest).photos[0];
  const manual = { ...entry, frame: { ...landscape, faces: 0 }, region: null, point };
  const read = (photo: unknown) => readManifest(Buffer.from(JSON.stringify({ quiz, photos: [photo] })));
  assert.ok(read(manual));
  assert.ok(isPoint(point));
  for (const bad of [null, {}, 0, "center", [0, 1], { ...point, x: NaN }, { ...point, y: Infinity },
    { ...point, y: -0.001 }, { ...point, x: 1.01 }, { ...point, z: 0 }]) {
    assert.equal(isPoint(bad), false);
    assert.equal(read({ ...manual, point: bad }), null);
  }
  assert.equal(read({ ...entry, point }), null);
  assert.equal(read({ ...entry, region: null }), null);
  assert.equal(read({ ...entry, frame: manual.frame }), null);
  for (const extra of [{ expression: "smile" }, { pose: null }, { landmarks: [] }]) {
    assert.equal(read({ ...entry, frame: { ...entry.frame, ...extra } }), null);
  }
  const { authorize, post, calls } = fixture();
  const file = new File(["fixture"], "photo.png", { type: "image/png" });
  const make = (x: number) => makeBatch(quiz, [{ frame: landscape, region: null, point: { x, y: 0.5 } }], [file]);
  const { grant } = await (await authorize(await make(0.4))).json();
  assert.ok(grant);
  const result = await post(await make(0.5), { ...wrapped, "x-photo-approval": grant });
  assert.equal(result.status, 422);
  assert.deepEqual(calls, []);
});

test("a declined count or lost response cannot repeat itself or close all future starts", async () => {
  for (const fail of [false, true]) {
    const { setup, calls, status, upload, options } = fixture();
    setup.counted = fail ? 12345 : 120001;
    setup.fail = fail;
    const result = await upload(await batch([landscape]));
    assert.equal(result.status, fail ? 409 : 503);
    assert.deepEqual(await result.json(), { state: fail ? "uncertain" : "too-large" });
    assert.deepEqual(await status().json(), { vision: false, personal: "ready" });
    assert.equal(options.state.inspect().cycleMicros, fail ? 20_000 : 0);
    assert.equal(calls.length, fail ? 2 : 1);
  }
});

test("the private service withholds refusals and incomplete reports after settling verified charges", async () => {
  for (const kind of ["refused", "incomplete"] as const) {
    const { setup, upload, options, calls } = fixture();
    setup[kind] = true;
    const response = await upload(await batch([landscape]));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { state: "report-" + kind });
    assert.equal(options.state.inspect().cycleMicros, 1989);
    assert.equal(calls.length, 2);
    options.state.close();
  }
});

test("completed but unusable reports still settle, then allow a deliberate fresh run", async () => {
  const { setup, upload, options } = fixture();
  setup.invalid = true;
  const response = await upload(await batch([landscape]));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { state: "invalid-report" });
  assert.equal(options.state.inspect().cycleMicros, 1989);
  setup.invalid = false;
  assert.equal((await upload(await batch([landscape]))).status, 200);
});

test("three full photos can count past the old deadlines without retrying", async t => {
  const original = AbortSignal.timeout.bind(AbortSignal);
  const oldTimers = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", (ms: number) =>
    [30_000, 45_000, 90_000].includes(ms) ? oldTimers.signal : original(ms));
  const { calls, upload } = fixture(async () => { oldTimers.abort(); });
  const frames = Array.from({ length: 3 }, () => ({ ...landscape, photoId: crypto.randomUUID() }));
  const response = await upload(await batch(frames));
  assert.equal(response.status, 200);
  assert.deepEqual(calls, ["/v1/responses/input_tokens", "/v1/responses"]);
  const deadlines = timeout.mock.calls.map(call => call.arguments[0]);
  assert.ok(deadlines.includes(255_000));
  assert.ok(deadlines.includes(180_000));
});

test("a lost count connection releases the reservation and never sends a report", async () => {
  const { options, calls, upload } = fixture(async () => { throw Error("private"); });
  const response = await upload(await batch([landscape]));
  assert.deepEqual(await response.json(), { state: "count-network" });
  assert.deepEqual(calls, ["/v1/responses/input_tokens"]);
  assert.equal(options.state.inspect().cycleMicros, 0);
});

test("denied counts release the hold and return safe actionable states without upstream text", async () => {
  const denials = [[400, "request"], [401, "credentials"], [403, "access"], [404, "access"],
    [413, "too-large"], [429, "quota"], [500, "count-service"]] as const;
  for (const [status, state] of denials) {
    const { setup, upload, options, calls } = fixture();
    setup.denial = status;
    const response = await upload(await batch([landscape]));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { state });
    assert.deepEqual(calls, ["/v1/responses/input_tokens"]);
    assert.equal(options.state.inspect().cycleMicros, 0);
  }
});

test("a size denial after generation starts keeps the unverified charge without retrying", async () => {
  const { setup, upload, options, calls } = fixture(async () => { setup.denial = 413; });
  const response = await upload(await batch([landscape]));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { state: "too-large" });
  assert.deepEqual(calls, ["/v1/responses/input_tokens", "/v1/responses"]);
  assert.equal(options.state.inspect().cycleMicros, 20_000);
});
