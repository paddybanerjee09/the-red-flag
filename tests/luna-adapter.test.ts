import assert from "node:assert/strict";
import test from "node:test";
import { outputLimit } from "../lib/photo/budget.ts";
import { createOfflineLunaAdapter } from "../lib/photo/luna-adapter.ts";
import { batch, complete, rejected, reply, setup } from "./mock-photo.ts";

const model = "gpt-6-luna-2026-12-25";
const usage = {
  input_tokens: 8001, output_tokens: 2001, total_tokens: 10002,
  input_tokens_details: { cached_tokens: 4000 }, output_tokens_details: { reasoning_tokens: 800 },
};
const answer = { ...complete(reply), model, usage };
const json = { "content-type": "application/json" };
const noNetwork = async () => { throw new Error("Unexpected network request"); };

test("only final Luna usage can settle a hold, with one rounding step and no double counting", () => {
  assert.throws(() => createOfflineLunaAdapter(undefined as never), /in-memory/);
  const { verifiedCost } = createOfflineLunaAdapter(noNetwork);
  const cost = (fields: object) => verifiedCost({ ...answer, ...fields }, 120_000);
  assert.equal(cost({}), 2001);
  assert.equal(cost({ usage: { input_tokens: 120_000, output_tokens: 8192, total_tokens: 128192 } }), 19096);
  assert.equal(cost({ usage: {
    input_tokens: 120_000, output_tokens: outputLimit, total_tokens: 120_000 + outputLimit,
  } }), 35_000);
  for (const model of [undefined, 1, "gpt-6", "gpt-6-luna-preview", "gpt-6-luna-2026-02-29",
    "gpt-6-luna-2026-01", "gpt-6-luna-2026-12-25-extra"]) assert.equal(cost({ model }), undefined);
  for (const status of [undefined, "in_progress", "queued", "unknown"]) assert.equal(cost({ status }), undefined);
  for (const invalid of [
    undefined, null, {}, { ...usage, total_tokens: 0 }, { ...usage, total_tokens: undefined },
    { ...usage, input_tokens: "8001" }, { ...usage, input_tokens: 8000.5, output_tokens: 2001.5 },
    { input_tokens: 0, output_tokens: 9, total_tokens: 9 },
    { input_tokens: 9, output_tokens: 0, total_tokens: 9 },
    { input_tokens: 10, output_tokens: -1, total_tokens: 9 },
    { input_tokens: 2 ** 53, output_tokens: 1, total_tokens: 2 ** 53 },
    { ...usage, input_tokens_details: { cached_tokens: 8002 } },
    { ...usage, output_tokens_details: { reasoning_tokens: -1 } },
    { ...usage, output_tokens_details: { reasoning_tokens: 2002 } },
  ]) assert.equal(cost({ usage: invalid }), undefined);
});

async function exercise(send: () => Promise<Response>, status: number, micros: number, stopped = false) {
  let calls = 0;
  const client = setup(createOfflineLunaAdapter(async () => {
    if (++calls === 1) return send();
    return Response.json({ ...answer, ...complete({ edits: [] }) });
  }));
  const body = await batch();
  const result = await client.post(body, await client.permit(body));
  if (status === 200) {
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), reply);
  } else await rejected(result, status);
  assert.equal(calls, status === 200 ? 2 : 1);
  const ledger = client.store.budget.inspect();
  assert.equal(ledger.runs, 1);
  assert.equal(ledger.dailyMicros, micros);
  assert.equal(ledger.cycleMicros, micros);
  assert.equal(ledger.held, micros === 100_000 ? 1 : 0);
  assert.equal(ledger.stopped, stopped);
}

test("a refusal, truncation, invalid JSON report or invalid story is billed once and withheld", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  for (const fields of [
    { output: [{ ...answer.output[0], content: [{ type: "refusal", refusal: "declined" }] }] },
    { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } },
    { output: [{ ...answer.output[0], content: [{ type: "output_text", text: "{" }] }] },
    complete({ ...reply, report: {} }),
  ]) await exercise(async () => Response.json({ ...answer, ...fields }), 503, 2001);
  assert.equal(network.mock.callCount(), 0);
});

test("an unconfirmed charge keeps the hold and an exceeded token bound freezes starts", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  for (const fields of [
    { model: "other" }, { usage: undefined }, { usage: { ...usage, total_tokens: 10003 } }, { status: "queued" },
  ]) await exercise(async () => Response.json({ ...answer, ...fields }), 409, 100_000);
  for (const usage of [
    { input_tokens: 130_000, output_tokens: 8192, total_tokens: 138192 },
    { input_tokens: 100, output_tokens: outputLimit + 1, total_tokens: outputLimit + 101 },
  ]) await exercise(async () => Response.json({ ...answer, usage }), 409, 100_000, true);
  assert.equal(network.mock.callCount(), 0);
});

test("SDK connection failures, redirects, 429 and server errors never trigger retries or expose provider data", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  for (const status of [307, 429, 500, 503]) {
    const cancelled = t.mock.fn();
    await exercise(async () => new Response(new ReadableStream({ cancel: cancelled }), {
      status, headers: { "x-should-retry": "true", "retry-after": "0", location: "https://other.invalid" },
    }), 409, 100_000);
    assert.equal(cancelled.mock.callCount(), 1);
  }
  await exercise(async () => { throw new Error("private provider failure"); }, 409, 100_000);
  assert.equal(network.mock.callCount(), 0);
});

test("the whole JSON envelope must be valid UTF-8 and fit in 1 MiB, even without a length header", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  const limit = 1024 * 1024;
  const data = Buffer.from(JSON.stringify(answer));
  const space = Buffer.alloc(limit - data.length, 32);
  await exercise(async () => new Response(Buffer.concat([data, space]), { headers: json }), 200, 4002);
  for (const length of [undefined, String(limit), String(limit + 1)]) {
    const cancelled = t.mock.fn();
    const headers = length ? { ...json, "content-length": length } : json;
    await exercise(async () => new Response(new ReadableStream({
      start(controller) { controller.enqueue(data); controller.enqueue(space); controller.enqueue(Uint8Array.of(32)); },
      cancel: cancelled,
    }), { headers }), 409, 100_000);
    assert.equal(cancelled.mock.callCount(), 1);
  }
  const invalid = Buffer.from(data);
  invalid[invalid.indexOf("book")] = 255;
  for (const response of [
    new Response(invalid, { headers: json }), new Response("{", { headers: json }),
    new Response(data, { headers: { ...json, "content-length": String(data.length + 1) } }),
    new Response(data, { headers: { "content-type": "text/plain" } }),
  ]) await exercise(async () => response, 409, 100_000);
  assert.equal(network.mock.callCount(), 0);
});
