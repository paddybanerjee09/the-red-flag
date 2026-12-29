import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { crc32 } from "node:zlib";
import { personalJobMs, personalProviderMs } from "../lib/photo/edition.ts";
import { cycleLimit, holdMicros, inputLimit, outputForCount, stageCeiling } from "../lib/photo/budget.ts";
import sharp from "sharp";
import { makeBatch, readManifest } from "../lib/photo/batch.ts";
import { isPoint, type PhotoSelection } from "../lib/photo/context.ts";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { PersonalBudget } from "../lib/photo/personal-budget.ts";
import { evaluatePrivateBatch, personalService, personalState, projectGrant, projectKey } from "../lib/photo/personal.ts";
import { landscape, quiz, region } from "./luna-fixtures.ts";
import { adults, batch, complete, eligibility, preflight, wrapped } from "./mock-photo.ts";
import { compactFixture } from "./compact-fixture.ts";
import { compactSchema, expandCompact } from "../lib/photo/compact.ts";
import { writerDraft } from "../lib/photo/wire.ts";

const origin = "http://127.0.0.1:4173";
const endpoint = origin + "/api/photo";
const testKey = "sk-" + "test-only".repeat(4);
const confirmation = "grant-only,permission,one-report";
const jobId = "a".repeat(64);
const dispatch = { session: "test", cycleCeiling: cycleLimit };
const evaluation = { ...dispatch, session: jobId, jobId };
const reportCalls = ["/v1/responses/input_tokens", "/v1/responses", "/v1/responses/input_tokens", "/v1/responses"];
const testGrant = {
  keyHash: createHash("sha256").update(testKey).digest("hex"), jobId,
  grantOnly: true, expires: Date.now() + 86_400_000, cycleCeilingMicros: cycleLimit,
};
// Process-isolated test allocation. The key is synthetic and no transport is live.
process.env.REDFLAG_VERIFIED_GRANT_JSON = JSON.stringify(testGrant);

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
  assert.equal(first.reserve("new", now, 120_000, dispatch), null);
  assert.equal(second.reserve("new", now, 120_000, dispatch), "unavailable");
  assert.equal(second.inspect().cycleMicros, 120_000);
  assert.ok(second.settle("new", now, 2000));
  assert.equal(first.settle("new", now, 0), false);
  assert.equal(first.inspect().cycleMicros, 22_000);
});

test("owner verification is explicit, key-bound, job-bound and valid for the entire deadline", () => {
  try {
    for (const bad of [{ grantOnly: false }, { expires: Date.now() + 30_000 }, { cycleCeilingMicros: -1 },
      { cycleCeilingMicros: 100.1 }, { keyHash: "wrong" }]) {
      process.env.REDFLAG_VERIFIED_GRANT_JSON = JSON.stringify({ ...testGrant, ...bad });
      assert.equal(projectGrant(testKey, jobId), undefined);
    }
    delete process.env.REDFLAG_VERIFIED_GRANT_JSON;
    assert.equal(projectGrant(testKey), undefined);
  } finally {
    process.env.REDFLAG_VERIFIED_GRANT_JSON = JSON.stringify(testGrant);
  }
  assert.equal(projectGrant(testKey, jobId), cycleLimit);
  assert.equal(projectGrant(testKey, "b".repeat(64)), undefined);
});

const day = 86_400_000;
const halfHour = day / 48;

test("100 attempts survive UTC midnight and restarts, a job cannot take slot 101", t => {
  const connections: PersonalBudget[] = [];
  t.after(() => connections.forEach(db => db.close()));
  const dir = temporary(t);
  const open = () => {
    const state = new PersonalBudget(join(dir, "shared.sqlite"));
    connections.push(state);
    return state;
  };
  let db = open();
  const start = Date.UTC(2026, 11, 26) - 1;
  for (let i = 0; i < 100; i++) {
    if (i === 20 || i === 50) db = open();
    const now = start + Math.floor(i / 25) * halfHour;
    const id = "case" + i;
    assert.equal(db.reserve(id, now, 120_000, evaluation), null);
    assert.equal(db.reserve("parallel", now, 120_000, { ...evaluation, jobId: "b".repeat(64) }),
      (i + 1) % 25 === 0 ? "limited" : "busy");
    assert.equal(db.settleStage(id, now, "writer", 1700), true);
    assert.equal(db.settleStage(id, now, "writer", 0), false);
    assert.equal(db.settleStage(id, now, "editor", 1000), true);
    db.releaseJob(id);
    if (i === 19) assert.equal(db.inspect().cycleMicros, 20 * 2700);
    if (i === 24) {
      assert.equal(db.reserve("early", start + halfHour - 1, 120_000, evaluation), "limited");
      assert.equal(db.remaining(start + halfHour - 1, jobId, jobId).waitSeconds, 1);
    }
    if (i === 49) assert.equal(db.reserve("network", start + 2 * halfHour - 1, 120_000, dispatch), "limited");
  }
  assert.equal(db.inspect().dailyMicros, 75 * 2700);
  assert.equal(db.remaining(start + day - 1, jobId, jobId).jobAttempts, 0);
  assert.equal(db.reserve("rolling", start + day - 1, 120_000, dispatch), "limited");
  assert.equal(db.reserve("job", start + day, 120_000, evaluation), "unavailable");
  assert.equal(db.reserve("new", start + day, 120_000, dispatch), null);
  assert.equal(db.reserve("old-job", start + 40 * day, 120_000, evaluation), "unavailable");
});

test("daily and cycle debits persist, verified partial charges credit only the original day", t => {
  const db = new PersonalBudget(":memory:");
  t.after(() => db.close());
  for (let i = 0; i < 300; i++) {
    const at = Math.floor(i / 100) * day + (Math.floor(i / 25) % 4) * halfHour;
    assert.equal(db.reserve(String(i), at, 120_000, dispatch), null);
    if (i === 99) assert.equal(db.reserve("daily", day - 1, 120_000, dispatch), "daily");
  }
  assert.equal(db.inspect().cycleMicros, cycleLimit);
  assert.equal(db.reserve("cycle", 3 * day, 120_000, dispatch), "cycle");
  assert.equal(db.settleStage("299", 3 * day, "writer", 2000), true);
  assert.equal(db.inspect().dailyMicros, 0);
  assert.equal(db.inspect().cycleMicros, cycleLimit - holdMicros / 2 + 2000);
  assert.equal(db.settleStage("299", 4 * day, "editor", 100), false);
  assert.equal(db.check(day), "unavailable");
  db.sweep(60 * day);
  assert.equal(db.inspect().runs, 0);
  assert.equal(db.inspect().days, 0);
  assert.equal(db.check(59 * day), "unavailable");
  assert.equal(db.inspect().cycleMicros, cycleLimit - 48_000);
});

test("two maximum passes settle one hold across UTC midnight without debiting the new day", t => {
  const db = new PersonalBudget(":memory:");
  t.after(() => db.close());
  const last = { ...dispatch, cycleCeiling: holdMicros };
  assert.equal(db.reserve("full", day - 2, inputLimit, last), null);
  assert.equal(db.settleStage("full", day - 1, "writer", 50_000), true);
  assert.equal(db.inspect().held, 1);
  assert.equal(db.inspect().dailyMicros, holdMicros);
  assert.equal(db.settleStage("full", day, "editor", 50_000), true);
  assert.equal(db.inspect().held, 0);
  assert.equal(db.inspect().dailyMicros, 0);
  assert.equal(db.inspect().cycleMicros, holdMicros);
  assert.equal(db.settleStage("full", day, "editor", 0), false);
  assert.equal(db.reserve("extra", day, inputLimit, last), "cycle");
});

test("two launchers race for the last hold and preserve an unresolved editor across restart", t => {
  const connections: PersonalBudget[] = [];
  t.after(() => connections.forEach(db => db.close()));
  const path = join(temporary(t), "race.sqlite");
  const open = () => {
    const db = new PersonalBudget(path);
    connections.push(db);
    return db;
  };
  const a = open(), b = open();
  const last = { ...dispatch, cycleCeiling: holdMicros };
  assert.equal(a.check(1), null);
  assert.equal(b.check(1), null);
  assert.equal(a.reserve("no-grant", 1, 120000), "unavailable");
  assert.equal(a.reserve("too-large", 1, 120001, last), "unavailable");
  assert.equal(a.reserve("pending", 1, 120000, last), null);
  assert.equal(b.reserve("over", 1, 120000, last), "cycle");
  assert.equal(a.settleStage("pending", 2, "writer", 2324), true);
  assert.equal(b.settleStage("pending", 2, "writer", 0), false);
  assert.equal(b.settle("pending", 2, 0), false);
  assert.equal(open().inspect().cycleMicros, 52_324);
  assert.equal(stageCeiling(inputLimit), 50_000);
  assert.equal(b.settleStage("pending", 3, "editor", 50_001), false);
  assert.equal(open().reserve("later", 4, 120000, dispatch), "unavailable");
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
      const editor = body.text.format.name === "wrapped_review";
      if (editor) assert.equal(body.input[0].content.length, 1);
      else contexts.push(JSON.parse(body.input[0].content[1].text));
      if (path.endsWith("input_tokens")) await beforeCount?.();
      if (path.endsWith("input_tokens")) return Response.json({ object: "response.input_tokens", input_tokens: setup.counted });
      if (setup.fail) throw Error("Lost response");
      const { photoCount } = JSON.parse(body.input[0].content[0].text);
      if (!editor) assert.deepEqual(body.text.format.schema, compactSchema(quiz, photoCount));
      const response = complete(editor ? { edits: [] } : compactFixture(photoCount));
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
  assert.deepEqual(await result.json(), expandCompact(writerDraft(compactFixture()), quiz, [landscape]));
  assert.deepEqual(calls, reportCalls);
  assert.deepEqual(await status().json(), { vision: false, personal: "ready" });
  assert.equal((await upload(await batch([landscape]))).status, 200);
  assert.deepEqual(calls, [...reportCalls, ...reportCalls]);
  assert.equal(options.state.inspect().cycleMicros, 4 * 3533);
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
    assert.equal(options.state.inspect().cycleMicros, 50_000);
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
    assert.equal(options.state.inspect().cycleMicros, 3533);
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
  assert.equal(options.state.inspect().cycleMicros, 3533);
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
  assert.deepEqual(calls, reportCalls);
  const deadlines = timeout.mock.calls.map(call => call.arguments[0]);
  assert.ok(deadlines.includes(personalJobMs));
  assert.ok(deadlines.includes(personalProviderMs));
});

test("a lost count connection retains the writer hold and never sends a report", async () => {
  const { options, calls, upload } = fixture(async () => { throw Error("private"); });
  const response = await upload(await batch([landscape]));
  assert.deepEqual(await response.json(), { state: "count-network" });
  assert.deepEqual(calls, ["/v1/responses/input_tokens"]);
  assert.equal(options.state.inspect().cycleMicros, 50_000);
});

test("denied counts release the unused editor hold and return safe actionable states without upstream text", async () => {
  const denials = [[400, "request"], [401, "credentials"], [403, "access"], [404, "access"],
    [413, "too-large"], [429, "quota"], [500, "count-service"]] as const;
  for (const [status, state] of denials) {
    const { setup, upload, options, calls } = fixture();
    setup.denial = status;
    const response = await upload(await batch([landscape]));
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { state });
    assert.deepEqual(calls, ["/v1/responses/input_tokens"]);
    assert.equal(options.state.inspect().cycleMicros, 50_000);
  }
});

test("a size denial after generation starts keeps the unverified charge without retrying", async () => {
  const { setup, upload, options, calls } = fixture(async () => { setup.denial = 413; });
  const response = await upload(await batch([landscape]));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { state: "too-large" });
  assert.deepEqual(calls, reportCalls.slice(0, 2));
  assert.equal(options.state.inspect().cycleMicros, 50_000);
});

test("the frozen command and the launcher share the exact reviewed pipeline and one ledger", async t => {
  const { options, calls, upload } = fixture();
  const { state } = options;
  t.after(() => state.close());
  const body = await batch([landscape]);
  const { manifest } = await preflight(body);
  const originals = [Buffer.from(await body.slice(4 + Buffer.byteLength(manifest)).arrayBuffer())];
  const signal = new AbortController().signal;
  const test = { ...options, jobId, manifest, originals, signal };
  const unknown = await evaluatePrivateBatch({ ...test, jobId: "f".repeat(64) });
  assert.equal(unknown.status, 503);
  const mismatch = await evaluatePrivateBatch({ ...test, originals: [Buffer.alloc(originals[0].length)] });
  assert.equal(mismatch.status, 422);
  assert.equal(state.inspect().runs, 0);
  assert.deepEqual(calls, []);
  const usage: unknown[] = [];
  const result = await evaluatePrivateBatch({ ...test, onUsage: data => usage.push(data) });
  assert.equal(result.status, 200);
  assert.deepEqual(calls, reportCalls);
  assert.deepEqual(usage, ["writer", "editor"].map(stage =>
    ({ stage, branch: "high", limit: outputForCount(12345), input: 12345, output: 890, reasoning: 0, micros: 3533, edits: stage === "editor" ? 0 : undefined })));
  const second = await upload(body);
  assert.deepEqual(await result.json(), await second.json());
  assert.deepEqual(calls, [...reportCalls, ...reportCalls]);
  assert.equal(state.remaining(Date.now(), jobId, jobId).jobAttempts, 99);
  assert.equal(state.remaining(Date.now()).attempts, 98);
  assert.equal(state.inspect().cycleMicros, 4 * 3533);
});

test("incomplete generation metrics count only message text and never include untrusted metadata", async t => {
  const body = await batch([landscape]);
  const { manifest } = await preflight(body);
  const originals = [Buffer.from(await body.slice(4 + Buffer.byteLength(manifest)).arrayBuffer())];
  for (const [reason, label] of [["max_output_tokens", "token-limit"], ["content_filter", "filtered"], ["private cause", "other"]]) {
    const { options, calls } = fixture();
    t.after(() => options.state.close());
    const send = async (...args: Parameters<typeof options.send>) => {
      const response = await options.send(...args);
      if (calls.length === 1) return response;
      return Response.json({ ...await response.json(),
        status: "incomplete", incomplete_details: { reason },
        output: [
          { type: "reasoning", content: [{ type: "output_text", text: "private details" }] },
          { type: "message", content: [
            { type: "output_text", text: "á b" },
            { type: "refusal", text: "unreleased" },
            { type: "output_text", text: "\n \t" },
          ] },
        ],
      });
    };
    const events: unknown[] = [];
    const result = await evaluatePrivateBatch({ ...options, send, jobId, manifest, originals,
      signal: new AbortController().signal, onUsage: entry => events.push(entry) });
    assert.equal(result.ok, false);
    assert.deepEqual(calls, reportCalls.slice(0, 2));
    assert.deepEqual(events, [{ stage: "writer", limit: outputForCount(12345), input: 12345, output: 890, reasoning: 0, micros: 3533,
      branch: undefined, field: undefined, edits: undefined, issue: "report-incomplete",
      incomplete: { reason: label, textBytes: 7, whitespaceBytes: 4 } }]);
    assert.equal(options.state.inspect().cycleMicros, 3533);
  }
});

test("five full 12 MiB synthetic stills pass normalization together before a single reservation", async t => {
  const { options, calls } = fixture();
  t.after(() => options.state.close());
  const originals: Buffer[] = [];
  const photos = [];
  for (let position = 1; position <= 5; position++) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160">' +
      '<rect width="320" height="160" fill="#333"/><circle cx="' + 40 * position + '" cy="80" r="32" fill="#eee"/></svg>';
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    const chunk = (size: number) => {
      const bytes = Buffer.alloc(size);
      bytes.writeUInt32BE(size - 12);
      bytes.write("raNd", 4);
      bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), size - 4);
      return bytes;
    };
    const half = 6 * 1024 * 1024;
    const file = Buffer.concat([png.subarray(0, 33), chunk(half), chunk(half - png.length), png.subarray(33)]);
    originals.push(file);
    photos.push({ position, size: file.length, digest: createHash("sha256").update(file).digest("hex"),
      mime: "image/png", region, frame: { ...landscape, photoId: randomUUID() } });
  }
  const result = await evaluatePrivateBatch({
    ...options, jobId, manifest: JSON.stringify({ quiz, photos }), originals, signal: new AbortController().signal,
  });
  assert.equal(result.status, 200);
  assert.deepEqual(calls, reportCalls);
  assert.equal(options.state.inspect().runs, 1);
});

test("the editor has an independent count and cannot leak a draft on failure or overrun", async t => {
  const body = await batch([landscape]);
  const { manifest } = await preflight(body);
  const originals = [Buffer.from(await body.slice(4 + Buffer.byteLength(manifest)).arrayBuffer())];
  for (const failure of ["patch", "lost", "refusal", "overrun", "timeout"]) {
    const controller = new AbortController();
    const { options } = fixture();
    const { state } = options;
    t.after(() => state.close());
    const requests: unknown[] = [];
    const result = await evaluatePrivateBatch({
      ...options, jobId, manifest, originals, signal: controller.signal,
      async send(url, init) {
        const content = JSON.parse(String(init?.body));
        requests.push(content);
        if (requests.length <= 2) return options.send(url, init);
        assert.equal(state.inspect().cycleMicros, 53_533);
        if (requests.length === 3) return Response.json({ object: "response.input_tokens", input_tokens: 3000 });
        if (failure === "lost") throw new Error("lost response");
        if (failure === "timeout") {
          controller.abort(new DOMException("Timed out", "TimeoutError"));
          return Response.json({ status: "completed" });
        }
        const input = failure === "overrun" ? 3001 : 3000;
        const output = complete({ edits: [{ field: "score", text: "99" }] }).output;
        return Response.json({
          status: "completed", model: "gpt-6-luna", service_tier: "default",
          output: failure === "refusal" ? [{ ...output[0], content: [{ type: "refusal" }] }] : output,
          usage: { input_tokens: input, output_tokens: 800, total_tokens: input + 800 },
        });
      },
    });
    const uncertain = ["lost", "overrun", "timeout"].includes(failure);
    assert.equal(requests.length, 4);
    for (const i of [0, 2]) assert.deepEqual(requests[i + 1], {
      ...requests[i] as object, store: false, service_tier: "default", max_output_tokens: outputForCount(i === 0 ? 12345 : 3000),
    });
    assert.deepEqual(await result.json(), { state: uncertain ? "uncertain" :
      failure === "refusal" ? "report-refused" : "invalid-report" });
    assert.equal(state.inspect().stopped, failure === "overrun");
    assert.equal(state.inspect().cycleMicros, 3533 + (uncertain ? 50_000 : 1150));
    assert.equal(state.inspect().runs, 1);
  }
});
