import assert from "node:assert/strict";
import { outputLimit } from "../lib/photo/budget.ts";
import { writerDraft } from "../lib/photo/wire.ts";
import { validateReply } from "../lib/photo/reply.ts";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import sharp from "sharp";
import { fixture } from "./story-fixture.mjs";
import { fileByteLimit, makeBatch, uploadLimit } from "../lib/photo/batch.ts";
import type { Region } from "../lib/photo/context.ts";
import { generateReport, type MockTransport } from "../lib/photo/report.ts";
import { replySchema } from "../lib/photo/reply.ts";
import { createPhotoService, normalizedLimit } from "../lib/photo/service.ts";
import { book, frame, landscape, picks, quiz, region } from "./luna-fixtures.ts";
import {
  adults, allow, batch, complete, eligibility, endpoint, injection, preflight, rejected, reply, setup,
} from "./mock-photo.ts";

test("the production service and incomplete mock configurations stay off", async () => {
  const { service } = setup();
  for (const config of [undefined, ...Object.keys(service).map(key => ({ ...service, [key]: undefined }))]) {
    const { GET, POST } = createPhotoService(config);
    const response = GET(new Request(endpoint));
    assert.deepEqual(await response.json(), { vision: false });
    assert.match(response.headers.get("set-cookie")!, /HttpOnly; Path=\/api\/photo; SameSite=Strict; Max-Age=1800; Secure/);
    for (const action of ["1", "eligibility", "preflight", "wrapped"]) {
      const request = new Request(endpoint, { method: "POST", headers: { "x-photo-request": action }, body: "x" });
      await rejected(await POST(request));
      assert.equal(request.bodyUsed, false);
    }
  }
});

test("both age limits are inclusive, uploader affirmation and a valid session are required", async () => {
  const { approve, post } = setup();
  for (const input of [
    { subjectAge: 27 }, { ...adults, uploaderAdult: false }, { ...adults, name: "Alex" },
    ...[17, 126, 25.5, "27"].map(subjectAge => ({ ...adults, subjectAge })),
  ]) await rejected(await post(JSON.stringify(input), eligibility));
  await rejected(await post("{", eligibility));
  const dropped = await post(JSON.stringify(adults), { ...eligibility, cookie: "" });
  assert.equal(dropped.headers.get("x-photo-session"), "expired");
  await rejected(dropped);
  await approve(18);
  await approve(125);
});

test("a submission needs permission, its own session and the exact approved age", async () => {
  const { approve, permit, session, post, sent, checks } = setup();
  const body = await batch();
  const headers = await permit(body);
  const invalidHeaders: Record<string, string>[] = [
    { "x-photo-request": "1" }, { cookie: session() }, { "x-photo-consent": "permission,luna" },
    { "x-photo-approval": "" }, { origin: "https://elsewhere.test" }, { "sec-fetch-site": "cross-site" },
    { "content-type": "application/json" }, { "content-encoding": "gzip" },
  ];
  for (const extra of invalidHeaders) await rejected(await post(body, { ...headers, ...extra }));
  await rejected(await post(JSON.stringify(await preflight(body)), await approve(28)));
  assert.deepEqual(checks, []);
  assert.equal(sent.length, 0);
});

test("expiry and replay cannot invoke the transport, including simultaneous submissions", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  const firstSession = setup();
  const body = await batch();
  const old = await firstSession.permit(body);
  t.mock.timers.tick(30 * 60_000);
  const expired = await firstSession.post(body, old);
  assert.equal(expired.headers.get("x-photo-session"), "expired");
  await rejected(expired);
  const { permit, post, sent } = setup({ admission: firstSession.store });
  const headers = await permit(body);
  const [first, duplicate] = await Promise.all([post(body, headers), post(body, headers)]);
  assert.equal(first.status, 200);
  await rejected(duplicate);
  await rejected(await post(body, headers));
  assert.equal(sent.length, 2);
});

test("rejected attempts share the eligibility rate limit", async () => {
  const { post, sent } = setup();
  for (let i = 0; i < 10; i++) await rejected(await post("{}", i % 2 ? eligibility : { "x-photo-request": "preflight" }));
  await rejected(await post(JSON.stringify(adults), eligibility), 429);
  assert.equal(sent.length, 0);
});

test("invalid sizes, duplicate selections and broken byte pairing stop before screening", async () => {
  const body = await batch([frame, landscape]);
  const bytes = Buffer.from(await body.arrayBuffer());
  const end = 4 + bytes.readUInt32BE(0);
  const manifest = bytes.subarray(4, end).toString();
  assert.ok(!manifest.includes("private-photo"));
  const swap = (from: string | RegExp, to: string) => {
    const data = Buffer.from(manifest.replace(from, to));
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32BE(data.length);
    return new Blob([prefix, data, bytes.subarray(end)], { type: body.type });
  };
  const changed = new Uint8Array(bytes);
  changed[changed.length - 1] ^= 1;
  for (const value of [
    new Uint8Array([0, 0, 0, 2]), changed, body.slice(0, -1), new Blob([body, "extra"]),
    swap(landscape.photoId, frame.photoId), swap('"position":2', '"position":1'),
    swap('"mime":"image/png"', '"mime":"text/plain"'), swap('"faces":1', '"faces":7'),
    swap('"age":27', '"age":27,"unapproved":true'), swap('"region":', '"unapproved":'),
    swap(/"size":\d+/, '"size":8388609'),
  ]) {
    const { post, permit, sent, checks } = setup();
    assert.equal((await post(value, { ...await permit(body), "content-type": body.type })).status, 422);
    assert.deepEqual(checks, []);
    assert.equal(sent.length, 0);
  }
  const { post, permit, checks } = setup();
  await rejected(await post(body, { ...await permit(body), "content-length": String(uploadLimit + 1) }));
  await rejected(await post(body, { ...await permit(body), "content-length": String(body.size - 1) }));
  await assert.rejects(makeBatch(quiz, [], []));
  await assert.rejects(makeBatch(quiz, [{ frame, region }], [new File([new Uint8Array(fileByteLimit + 1)], "x.png")]));
  assert.deepEqual(checks, []);
});

test("a mislabeled file cannot reach general moderation or generation", async () => {
  const body = await makeBatch(quiz, [{ frame, region }], [new File(["fake"], "photo.png", { type: "image/png" })]);
  const { post, permit, sent, checks } = setup();
  assert.equal((await post(body, await permit(body))).status, 422);
  assert.deepEqual(checks, ["specialist original 1"]);
  assert.equal(sent.length, 0);
});

test("the writer pairs five ordered PNGs with the exact quiz and the editor receives only text", async () => {
  const frames = [frame, landscape, ...Array.from({ length: 3 }, () => ({ ...frame, photoId: randomUUID() }))];
  const answers = { ...quiz, name: "Zoë 李", gender: "Other", relationship: "A friend", age: 125 };
  const observations = frames.map((_, i) => ({ ...book, photo: i + 1 }));
  const buffers: Buffer[] = [];
  const digests: string[] = [];
  const checks: string[] = [];
  const sent: Parameters<MockTransport>[0][] = [];
  const { post, permit } = setup({
    screen: async input => {
      buffers.push(input.bytes);
      if (input.kind === "general") digests.push(input.digest);
      checks.push([input.kind, input.stage, input.photo].join(" "));
      return allow(input);
    },
    async transport(body) {
      assert.equal(checks.length, 15);
      sent.push(structuredClone(body));
      return complete(sent.length === 1 ? { observations, report: picks } : { edits: [] });
    },
  });
  const payload = await batch(frames, answers);
  const response = await post(payload, await permit(payload, 125));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { observations, report: picks });
  assert.deepEqual(checks, ["specialist original", "specialist normalized", "general normalized"]
    .flatMap(check => frames.map((_, index) => check + " " + (index + 1))));
  assert.equal(sent.length, 2);
  const [body, review] = sent;
  assert.equal(review.text.format.name, "wrapped_review");
  assert.equal(review.reasoning.effort, "xhigh");
  assert.equal(review.max_output_tokens, outputLimit);
  assert.equal(review.input[0].content.length, 1);
  const editor = review.input[0].content[0];
  assert.ok(editor.type === "input_text");
  assert.deepEqual(JSON.parse(editor.text), { questionnaire: answers, photoCount: 5,
    draft: writerDraft(validateReply({ observations, report: picks }, answers, Array(5))) });
  assert.equal(body.model, "gpt-6-luna");
  assert.equal(body.store, false);
  assert.deepEqual(body.tools, []);
  assert.equal(body.tool_choice, "none");
  assert.equal(body.reasoning.effort, "xhigh");
  assert.equal(body.max_output_tokens, outputLimit);
  assert.equal(body.text.format.strict, true);
  assert.deepEqual(body.text.format.schema, replySchema(answers, 5));
  assert.equal(body.input.length, 1);
  const { content } = body.input[0];
  assert.equal(content.length, 11);
  const first = content[0];
  assert.ok(first.type === "input_text");
  assert.deepEqual(JSON.parse(first.text), {
    questionnaire: answers, photoCount: 5,
  });
  for (const [i, summary] of frames.entries()) {
    const data = content[1 + 2 * i];
    const image = content[2 + 2 * i];
    assert.ok(data.type === "input_text" && image.type === "input_image");
    const { framing, brightness } = summary;
    assert.deepEqual(JSON.parse(data.text), { photo: i + 1, framing, brightness });
    assert.ok(image.image_url.startsWith("data:image/png;base64,"));
    const png = Buffer.from(image.image_url.split(",")[1], "base64");
    const meta = await sharp(png).metadata();
    assert.equal(meta.exif, undefined);
    assert.equal(meta.width, 520 + i);
    assert.equal(createHash("sha256").update(png).digest("hex"), digests[i]);
    assert.ok(!JSON.stringify(body).includes(summary.photoId));
  }
  assert.ok(!JSON.stringify(body).includes(injection));
  assert.ok(buffers.every(image => image.every(byte => byte === 0)));
});

test("a single failed, mismatched or inconclusive check stops the batch", async () => {
  const body = await batch([frame, landscape]);
  for (const failure of [
    { verdict: "block" }, { verdict: "uncertain" }, { verdict: "unknown" }, { photo: 1 },
    { stage: "normalized" }, { kind: "general" }, { digest: "" }, { detail: injection },
  ]) {
    const checks: string[] = [];
    const { post, permit, sent } = setup({
      screen: async input => {
        checks.push(input.stage);
        return input.photo === 2 ? { ...allow(input), ...failure } : allow(input);
      },
    });
    const headers = await permit(body);
    const response = await post(body, headers);
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { state: "rejected", photo: 2, reason: "rejected" });
    await rejected(await post(body, headers));
    assert.deepEqual(checks, ["original", "original"]);
    assert.equal(sent.length, 0);
  }
  for (const kind of ["specialist", "general"]) {
    const { post, permit, sent } = setup({
      screen: async input => input.stage === "normalized" && input.kind === kind
        ? { ...allow(input), verdict: "block" } : allow(input),
    });
    assert.equal((await post(body, await permit(body))).status, 422);
    assert.equal(sent.length, 0);
  }
});

test("an escalation on either version stops the batch with a restricted, empty signal", async () => {
  const body = await batch();
  for (const stage of ["original", "normalized"]) {
    const signals: unknown[][] = [];
    const { post, permit, sent } = setup({
      escalate: (...args: unknown[]) => { signals.push(args); },
      screen: async input => input.stage === stage ? { ...allow(input), verdict: "escalate" } : allow(input),
    });
    const response = await post(body, await permit(body));
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { state: "rejected", photo: 1, reason: "rejected" });
    assert.deepEqual(signals, [[]]);
    assert.equal(sent.length, 0);
  }
});

test("a timed-out screener cannot release a batch or trigger escalation", async t => {
  const deadline = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => deadline.signal);
  let signalled = false;
  const { post, permit, sent } = setup({
    screen: async () => {
      deadline.abort();
      return new Promise(() => {});
    },
    escalate: () => { signalled = true; },
  });
  const body = await batch();
  const response = await post(body, await permit(body));
  assert.equal(response.status, 422);
  assert.deepEqual(timeout.mock.calls.map(call => call.arguments[0]), [5_000, 90_000, 10_000]);
  assert.equal(signalled, false);
  assert.equal(sent.length, 0);
});

test("a detector cannot swap the cleared bytes or return an ambiguous selection", async () => {
  const body = await batch();
  const half = { ...region, width: region.width / 2 };
  for (const faces of [[], [region, region], [{ ...half, width: half.width - 0.001 }], [{ ...region, x: 1 }]]) {
    const { post, permit, sent } = setup({ detectFaces: async () => faces });
    const failure = await post(body, await permit(body));
    assert.deepEqual(await failure.json(), { state: "rejected", photo: 1, reason: "selection" });
    assert.equal(sent.length, 0);
  }
  const ambiguous = setup({ detectFaces: async () => [region, region] });
  const two = await batch([{ ...frame, faces: 2 }]);
  assert.equal((await ambiguous.post(two, await ambiguous.permit(two))).status, 422);
  const swapped = setup({ detectFaces: async image => { image[0] ^= 1; return [region]; } });
  await rejected(await swapped.post(body, await swapped.permit(body)));
  assert.equal(swapped.sent.length, 0);
  const exact = setup({ detectFaces: async () => [half] });
  assert.equal((await exact.post(body, await exact.permit(body))).status, 200);
});

test("cancellation stops assembly before touching another selected file", async () => {
  const controller = new AbortController();
  const opened: string[] = [];
  class LocalPhoto extends File {
    override async arrayBuffer() {
      opened.push(this.name);
      controller.abort();
      return super.arrayBuffer();
    }
  }
  const files = ["first", "second"].map(name => new LocalPhoto(["synthetic"], name, { type: "image/png" }));
  await assert.rejects(makeBatch(quiz, [frame, landscape].map(frame => ({ frame, region })), files, controller.signal));
  assert.deepEqual(opened, ["first"]);
});

test("an unavailable or stalled gate fails closed, even if it ignores cancellation", async t => {
  const deadline = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => deadline.signal);
  const body = await batch();
  const broken = setup({ screen: async () => { throw new Error(injection); } });
  assert.equal((await broken.post(body, await broken.permit(body))).status, 422);
  assert.equal(broken.sent.length, 0);
  const stalled = setup({
    detectFaces: async () => {
      deadline.abort();
      return new Promise<Region[]>(() => {});
    },
  });
  const result = await stalled.post(body, await stalled.permit(body));
  assert.deepEqual(await result.json(), { state: "rejected", photo: 1, reason: "selection" });
  assert.ok(timeout.mock.calls.every(call => [5_000, 90_000, 10_000, 12_000].includes(Number(call.arguments[0]))));
  assert.equal(stalled.sent.length, 0);
});

test("no approval carries through expiry during screening", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  const { permit, post, sent } = setup({ screen: async input => {
    if (input.kind === "general") t.mock.timers.tick(30 * 60_000);
    return allow(input);
  } });
  const body = await batch();
  const result = await post(body, await permit(body));
  assert.equal(result.headers.get("x-photo-session"), "expired");
  await rejected(result);
  assert.equal(sent.length, 0);
});

test("single and dual candidate schemas cover every supplied attraction answer, once each", async () => {
  for (const attraction of ["Male", "Female", "Both", "Other"]) {
    const answers = { ...quiz, attraction };
    const expected = fixture(78, 1, attraction, answers.relationship);
    const calls: string[] = [];
    const result = await generateReport(async body => {
      calls.push(body.text.format.name);
      const first = body.input[0].content[0];
      assert.ok(first.type === "input_text");
      assert.deepEqual(JSON.parse(first.text).questionnaire, answers);
      if (body.text.format.name === "wrapped_review") return complete({ edits: [] });
      assert.deepEqual(body.text.format.schema, replySchema(answers, 1));
      return complete(expected);
    }, answers, [frame], [Buffer.from("synthetic")], new AbortController().signal);
    assert.deepEqual(calls, ["cheater_wrapped", "wrapped_review"]);
    assert.deepEqual(result, expected);
  }
});

test("a completed response is the only way to open Wrapped, with no retries or fallback", async () => {
  const message = complete(reply).output[0];
  for (const invalid of [
    null, { status: "failed" }, { status: "incomplete", output: [message] },
    { ...complete(reply), error: { message: injection } },
    { ...complete(reply), incomplete_details: { reason: "max_output_tokens" } },
    ...[[], [message, message], [{ ...message, status: "incomplete" }],
      [{ ...message, content: [{ type: "refusal" }] }], [{ ...message, content: [{ type: "output_text", text: "{" }] }],
      [{ type: "function_call" }, message]].map(output => ({ status: "completed", output })),
    complete(picks), complete({ ...reply, observations: [] }), complete({ ...reply, extra: injection }),
    complete({ ...reply, report: { ...picks, caught: 105 } }),
  ]) {
    let calls = 0;
    await assert.rejects(generateReport(async () => {
      calls++;
      return invalid;
    }, quiz, [frame], [Buffer.from("test")], new AbortController().signal));
    assert.equal(calls, 1);
  }
});

test("transport errors, invalid replies and cancellation expose no diagnostics or input", async () => {
  for (const failure of ["throw", "invalid", "abort"]) {
    const controller = new AbortController();
    let calls = 0;
    let captured: Parameters<MockTransport>[0] | undefined;
    const { post, permit } = setup({ transport: async body => {
      calls++;
      captured = body;
      if (failure === "throw") throw new Error(injection);
      if (failure === "invalid") return complete({ ...reply, report: { ...picks, version: 0 } });
      controller.abort();
      return new Promise(() => {});
    } });
    const body = await batch();
    const headers = await permit(body);
    await rejected(await post(body, headers, controller.signal), failure === "invalid" ? 503 : 409);
    await rejected(await post(body, headers));
    assert.equal(calls, 1);
    assert.deepEqual(captured?.input[0].content, []);
  }
});

test("the normalized byte budget applies to the combined output, including the last image", async () => {
  assert.equal(normalizedLimit, 60 * 1024 * 1024);
  const oversized = setup({ maxNormalizedBytes: normalizedLimit + 1 });
  await rejected(await oversized.post(JSON.stringify(adults), eligibility));
  let oneSize = 0;
  const measure = setup({ screen: async input => {
    if (input.stage === "normalized") oneSize = input.bytes.length;
    return allow(input);
  } });
  const single = await batch();
  assert.equal((await measure.post(single, await measure.permit(single))).status, 200);
  assert.ok(oneSize > 0);
  const fit = setup({ maxNormalizedBytes: oneSize });
  assert.equal((await fit.post(single, await fit.permit(single))).status, 200);
  const tooLarge = setup({ maxNormalizedBytes: oneSize + 1 });
  const pair = await batch([frame, landscape]);
  const fail = await tooLarge.post(pair, await tooLarge.permit(pair));
  assert.equal(fail.status, 422);
  assert.deepEqual(await fail.json(), { state: "rejected", photo: 2, reason: "rejected" });
  assert.equal(tooLarge.sent.length, 0);
  assert.ok(tooLarge.checks.every(check => !check.startsWith("general")));
});
