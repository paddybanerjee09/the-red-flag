import { outputLimit } from "../lib/photo/budget.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { rehearseCounts, simulateReview } from "./luna-counts.ts";
import { prepare, submit } from "./luna-harness.ts";
import { cases, exampleFor } from "./luna-rehearsal.ts";

const valid = {
  grantOnly: true, lunaEnabled: true, standardShortRatesVerified: true,
  netGrantMicros: 400_000, spendRoomMicros: 400_000, expiresAt: Date.now() + 3_600_000,
  requestsRemaining: 4, tokensRemaining: 560_000,
};
const access = () => valid;
const reply = (n: unknown) => Response.json({ object: "response.input_tokens", input_tokens: n });

test("eight offline SDK counts preserve every generation input and pause twice before further holds", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => { throw new Error("Network disabled"); });
  const counted: string[] = [];
  const run = await rehearseCounts(access, async (i, body) => {
    assert.equal(i, counted.length);
    counted.push(body);
    return reply(120_000);
  });
  assert.equal(counted.length, 8);
  assert.deepEqual(run.rows.map(row => row.photos), [1, 5, 1, 5]);
  assert.equal(run.rows.reduce((n, row) => n + row.micros, 0), 400_000);
  const wires: string[][] = [];
  for (const [i, plan] of cases.entries()) {
    // Separate SDK generation fake checks the whole allowlist and ordered screen results.
    const input = await prepare(plan.set, plan.watch);
    const { calls } = await submit(input, { observations: input.observations, report: exampleFor(plan) });
    wires.push(calls);
    assert.equal(calls.length, 2);
    for (const [pass, wire] of calls.entries()) {
      const expected = JSON.parse(wire);
      assert.equal(expected.store, false);
      assert.equal(expected.max_output_tokens, outputLimit);
      delete expected.store;
      delete expected.max_output_tokens;
      assert.deepEqual(JSON.parse(counted[2 * i + pass]), expected, "Count and generation inputs diverged");
    }
  }
  assert.equal(network.mock.callCount(), 0);
  assert.ok(!JSON.stringify(run).includes("data:image"));
  // Independent hypothetical branches. No mock review ever has a transport.
  const preview = simulateReview(run, access);
  assert.equal(preview.stage(), "counts");
  assert.equal(preview.heldMicros(), 0);
  assert.equal(preview.approveCounts(run.reviewId), true);
  for (const [i, wire] of wires.entries()) {
    assert.equal(preview.reserve(wire), true);
    assert.equal(preview.heldMicros(), 100_000 * (i + 1));
    assert.equal(preview.finish(true), true);
    if (i === 0) {
      assert.equal(preview.stage(), "close-up");
      assert.equal(preview.approveCloseUp(true), true);
    }
  }
  assert.equal(preview.stage(), "complete");
  assert.equal(preview.reserve(wires[0]), false);
  assert.equal(preview.heldMicros(), 400_000);

  assert.equal(simulateReview(run, access).reserve(wires[0]), false);
  assert.equal(simulateReview(run, access).approveCounts("different"), false);
  for (const mode of ["reordered", "changed", "expired", "unverified", "failed", "missing review", "duplicate"]) {
    const limits = { ...valid };
    const plan = simulateReview(run, () => limits);
    assert.equal(plan.approveCounts(run.reviewId), true);
    if (mode === "expired") limits.expiresAt = 0;
    if (mode === "unverified") limits.standardShortRatesVerified = false;
    if (mode === "failed" || mode === "missing review" || mode === "duplicate") {
      assert.equal(plan.reserve(wires[0]), true);
      if (mode === "failed") assert.equal(plan.finish(false), false);
      if (mode === "missing review") assert.equal(plan.finish(true), true);
      assert.equal(plan.reserve(wires[1]), false);
      assert.equal(plan.heldMicros(), 100_000);
    } else {
      const wire = mode === "changed"
        ? wires[0].map(value => JSON.stringify({ ...JSON.parse(value), max_output_tokens: outputLimit + 1 }))
        : wires[mode === "reordered" ? 1 : 0];
      assert.equal(plan.reserve(wire), false);
      assert.equal(plan.heldMicros(), 0);
    }
    assert.equal(plan.stage(), "stopped");
    assert.equal(plan.reserve(wires[0]), false);
  }
});

test("unknown or exhausted grant, rate, account or price stops before the first count", async () => {
  let calls = 0;
  const respond = async () => { calls++; return reply(500); };
  for (const change of [
    { grantOnly: false }, { lunaEnabled: false }, { netGrantMicros: 399_999 }, { netGrantMicros: NaN },
    { spendRoomMicros: 399_999 }, { standardShortRatesVerified: false }, { tokensRemaining: 559_999 },
    { requestsRemaining: 0 }, { expiresAt: Date.now() },
  ]) await assert.rejects(rehearseCounts(() => ({ ...valid, ...change }), respond), /case 1$/);
  await assert.rejects(rehearseCounts(access, undefined as never), /case 1$/);
  await assert.rejects(rehearseCounts(access, respond, AbortSignal.abort()), /case 1$/);
  assert.equal(calls, 0);
});

test("bad counts withhold the entire rehearsal and never retry or expose diagnostics", async () => {
  for (const result of [
    reply(0), reply(120_001), reply(7.5), reply("20"), Response.json({ input_tokens: 20 }),
    new Response("private diagnostics", { status: 429 }), reply("x".repeat(4096)),
  ]) {
    let calls = 0;
    await assert.rejects(rehearseCounts(access, async () => {
      calls++;
      return result;
    }), { message: "Offline count rehearsal stopped at case 1" });
    assert.equal(calls, 1);
  }
});
