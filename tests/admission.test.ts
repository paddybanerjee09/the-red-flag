import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { region } from "./luna-fixtures.ts";
import { inputLimit, modeledMicros, outputLimit } from "../lib/photo/budget.ts";
import { MockAdmission } from "../lib/photo/admission.ts";
import { adults, batch, complete, eligibility, preflight, rejected, reply, setup, verified, wrapped } from "./mock-photo.ts";

const minute = 60_000;
const day = 1440 * minute;
const age = JSON.stringify(adults);

test("only a signed, unexpired session and the configured origin can request a grant", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  const a = setup();
  const invalid: Record<string, string>[] = [{ origin: "" }, { origin: "https://other.test" }, { cookie: "photo_session=" + randomUUID() },
    { cookie: a.cookie.replace(".1800100.", ".9800100.") }, { "sec-fetch-site": "cross-site" }];
  for (const extra of invalid) {
    await rejected(await a.post(age, { ...eligibility, ...extra }));
  }
  const body = await batch();
  const input = JSON.stringify(await preflight(body));
  const approval = await a.approve();
  await rejected(await a.post(body, { ...approval, ...wrapped, "content-type": body.type }));
  await rejected(await a.post(input, { ...approval, cookie: a.session() }));
  await rejected(await a.post(input, { ...approval, "x-photo-consent": "old" }));
  t.mock.timers.tick(30 * minute);
  const result = await a.post(input, approval);
  await rejected(result);
  assert.equal(result.headers.get("x-photo-session"), "expired");
  assert.equal(a.sent.length, 0);
});

test("a five-minute grant binds the exact ordered manifest and expires before reading the files", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  const a = setup();
  const body = await batch();
  const headers = await a.permit(body);
  const bytes = Buffer.from(await body.arrayBuffer());
  const wrong = Buffer.from(bytes);
  const name = JSON.parse((await preflight(body)).manifest).quiz.name;
  const start = wrong.indexOf(name);
  assert.ok(start > 4);
  wrong[start] = wrong[start] === 65 ? 66 : 65;
  await rejected(await a.post(new Blob([wrong], { type: body.type }), headers));
  await rejected(await a.post(body, headers));
  const another = await a.permit(body);
  t.mock.timers.tick(5 * minute);
  await rejected(await a.post(body, another));
  assert.deepEqual(a.checks, []);
  assert.equal(a.store.budget.inspect().runs, 0);
});

test("a fresh challenge must match the action and hostname, and failure or timeout admits no upload", async t => {
  const body = await batch();
  for (const override of [
    { success: false }, { hostname: "sub.example.test" }, { action: "different" },
    { challenge_ts: "bad" }, { challenge_ts: new Date(Date.now() - 5 * minute).toISOString() },
    { challenge_ts: new Date(Date.now() + minute).toISOString() },
  ]) {
    const a = setup({ verify: async () => ({ ...verified(), ...override }) });
    const value = JSON.stringify(await preflight(body));
    const headers = await a.approve();
    await rejected(await a.post(value, headers));
    await rejected(await a.post(value, headers));
    assert.equal(a.store.budget.inspect().runs, 0);
  }
  let calls = 0;
  const a = setup({ verify: async () => { calls++; throw new Error("private diagnostic"); } });
  const input = await preflight(body);
  const headers = await a.approve();
  for (const token of ["", null, " ", "x".repeat(2049)]) {
    await rejected(await a.post(JSON.stringify({ ...input, token }), headers));
  }
  assert.equal(calls, 0);
  await rejected(await a.post(JSON.stringify(input), headers), 503);
  assert.equal(calls, 1);
  const clock = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => clock.signal);
  const hanging = setup({ verify: async () => { clock.abort(); return new Promise(() => {}); } });
  await rejected(await hanging.post(JSON.stringify(input), await hanging.approve()), 503);
  assert.deepEqual(timeout.mock.calls.map(call => call.arguments[0]), [5000]);
  assert.equal(hanging.sent.length, 0);
});

test("two workers cannot redeem the same challenge, run ID, age approval or grant twice", async () => {
  const gate = Promise.withResolvers<void>();
  const entered = Promise.withResolvers<void>();
  const a = setup({ verify: async () => { entered.resolve(); await gate.promise; return verified(); } });
  let duplicates = 0;
  const b = setup({ admission: a.store, verify: async () => { duplicates++; return verified(); } });
  const body = await batch();
  const input = await preflight(body);
  const first = await a.approve();
  const waiting = a.post(JSON.stringify(input), first);
  await entered.promise;
  const second = await b.approve();
  await rejected(await b.post(JSON.stringify({ ...input, runId: randomUUID() }), second));
  await rejected(await b.post(JSON.stringify({ ...input, token: randomUUID() }), second));
  await rejected(await b.post(JSON.stringify(await preflight(body)), { ...first, cookie: a.cookie }));
  assert.equal(duplicates, 0);
  gate.resolve();
  const { grant } = await (await waiting).json();
  assert.ok(grant);
  const headers = { ...wrapped, "x-photo-approval": grant };
  const results = await Promise.all([a.post(body, headers), b.post(body, { ...headers, cookie: a.cookie })]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 422]);
  assert.equal(a.sent.length + b.sent.length, 2);
  assert.equal(a.store.budget.inspect().cycleMicros, 12000);
});

test("only verified addresses determine a shared network including IPv4 mappings and IPv6 /64", async () => {
  for (const [address, peer, other] of [
    ["192.0.2.1", "::ffff:192.0.2.1", "192.0.2.2"],
    ["2001:db8:1::1", "2001:0db8:1:0:abcd::7", "2001:db8:1:1::7"],
  ]) {
    const a = setup({ trustedAddress: () => address });
    for (let i = 0; i < 60; i++) {
      const result = await a.post("{}", { ...eligibility, cookie: a.session(), "x-forwarded-for": "192.0.2." + i });
      await rejected(result);
    }
    const b = setup({ admission: a.store, trustedAddress: () => peer });
    const limited = await b.post(age, { ...eligibility, "x-forwarded-for": other });
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
    await rejected(limited, 429);
    const c = setup({ admission: a.store, trustedAddress: () => other });
    assert.equal((await c.post(age, eligibility)).status, 200);
  }
  for (const invalid of [undefined, "", "not an IP"]) {
    const a = setup({ trustedAddress: () => invalid });
    await rejected(await a.post(age, { ...eligibility, "x-forwarded-for": "192.0.2.1" }), 503);
  }
});

test("two job slots are shared and a stale lease cannot authorize a later dispatch", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  const a = setup();
  const b = setup({ admission: a.store });
  const c = setup({ admission: a.store });
  const body = await batch();
  const [ha, hb, hc] = await Promise.all([a.permit(body), b.permit(body), c.permit(body)]);
  const actor = (cookie: string) => a.store.actor(new Request("https://example.test/api/photo", {
    headers: { cookie },
  }), "192.0.2.1");
  const lease = a.store.begin(actor(a.cookie), ha["x-photo-approval"]);
  const second = b.store.begin(actor(b.cookie), hb["x-photo-approval"]);
  const busy = await c.post(body, hc);
  assert.equal(busy.status, 503);
  assert.deepEqual(await busy.json(), { state: "busy" });
  b.store.finish(second, 0);
  const attempt = JSON.stringify(await preflight(body));
  const same = await a.post(attempt, await a.approve());
  assert.deepEqual(await same.json(), { state: "busy" });
  t.mock.timers.tick(89_999);
  assert.deepEqual(await (await a.post(attempt, await a.approve())).json(), { state: "busy" });
  t.mock.timers.tick(1);
  assert.throws(() => a.store.dispatch(actor(a.cookie), lease, 120_000));
  assert.equal((await a.post(body, await a.permit(body))).status, 200);
  assert.equal(a.sent.length, 2);
});

test("missing credit, unavailable state, stop switch and unknown token ceiling all fail closed", async () => {
  const body = await batch();
  const empty = setup({ admission: new MockAdmission() });
  await rejected(await empty.post(JSON.stringify(await preflight(body)), await empty.approve()), 503);
  for (const field of ["available", "stopped"] as const) {
    const a = setup({ detectFaces: async () => {
      a.store[field] = field === "stopped";
      return [region];
    } });
    await rejected(await a.post(body, await a.permit(body)), 503);
    await rejected(await a.post(age, eligibility), 503);
    assert.equal(a.sent.length, 0);
    assert.equal(a.store.budget.inspect().runs, 0);
  }
  for (const inputBound of [0, NaN, 120_001]) {
    const a = setup({ inputBound: () => inputBound });
    await rejected(await a.post(body, await a.permit(body)), 503);
    assert.equal(a.sent.length, 0);
    assert.equal(a.store.budget.inspect().runs, 0);
  }
});

test("one remaining reservation cannot fund two workers even when both pass preflight", async () => {
  const store = new MockAdmission();
  assert.ok(store.budget.setCycle({ start: Date.now(), end: Date.now() + day, availableMicros: 100_000 }));
  const a = setup({ admission: store });
  const b = setup({ admission: store });
  const body = await batch();
  const [ha, hb] = await Promise.all([a.permit(body), b.permit(body)]);
  const results = await Promise.all([a.post(body, ha), b.post(body, hb)]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 503]);
  assert.equal(a.sent.length + b.sent.length, 2);
  assert.equal(store.budget.inspect().cycleMicros, 12000);
});

test("a lost response cannot resend the run or release its hold, even after a restart of the worker", async () => {
  const a = setup({ transport: async () => { throw new Error("connection lost"); } });
  const b = setup({ admission: a.store });
  const body = await batch();
  const data = await preflight(body);
  const { grant } = await (await a.post(JSON.stringify(data), await a.approve())).json();
  const headers = { ...wrapped, "x-photo-approval": grant };
  await rejected(await a.post(body, headers), 409);
  await rejected(await b.post(body, { ...headers, cookie: a.cookie }));
  await rejected(await b.post(JSON.stringify({ ...data, token: randomUUID() }), await b.approve()));
  assert.equal(b.sent.length, 0);
  assert.equal(a.store.budget.inspect().held, 1);
  assert.equal(a.store.budget.inspect().dailyMicros, 100_000);
  assert.equal(a.store.budget.settle(data.runId, Date.now(), 5300), true);
  assert.equal(a.store.budget.settle(data.runId, Date.now(), 5300), false);
  assert.equal(a.store.budget.inspect().dailyMicros, 5300);
});

test("dispatch consumes a start even for a refused reply, while failures before dispatch are free", async () => {
  const a = setup({ transport: async () => ({ status: "incomplete" }) });
  const body = await batch();
  for (let i = 0; i < 3; i++) await rejected(await a.post(body, await a.permit(body)), 503);
  const limited = await a.post(JSON.stringify(await preflight(body)), await a.approve());
  await rejected(limited, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
  assert.equal(a.store.budget.inspect().dailyMicros, 18_000);
  const overrun = modeledMicros(inputLimit, outputLimit)! + 1;
  for (const cost of [undefined, NaN, overrun]) {
    const b = setup({ verifiedCost: () => cost, transport: async () => complete(reply) });
    await rejected(await b.post(body, await b.permit(body)), 409);
    assert.ok(b.store.budget.inspect().dailyMicros >= overrun);
  }
});

test("daily exhaustion has a precise Retry-After and a new UTC day retains the cycle debit", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: day - 12_345 });
  const a = setup();
  for (let i = 0; i < 100; i++) assert.equal(a.store.budget.reserve(randomUUID(), Date.now(), 120_000), null);
  const body = await batch();
  const data = JSON.stringify(await preflight(body));
  const daily = await a.post(data, await a.approve());
  assert.equal(daily.status, 429);
  assert.equal(daily.headers.get("retry-after"), "13");
  assert.deepEqual(await daily.json(), { state: "daily" });
  assert.equal(a.sent.length, 0);
  t.mock.timers.tick(12_345);
  assert.equal((await a.post(data, await a.approve())).status, 200);
  assert.equal(a.store.budget.inspect().dailyMicros, 0);
  assert.equal(a.store.budget.inspect().cycleMicros, 10_000_000);
});

test("a dispatched request keeps its reservation if the cost verifier fails", async () => {
  const a = setup({ verifiedCost: () => { throw new Error("private"); } });
  const body = await batch();
  await rejected(await a.post(body, await a.permit(body)), 409);
  assert.equal(a.store.budget.inspect().held, 1);
  assert.equal(a.store.budget.inspect().dailyMicros, 100_000);
});

test("disconnect holds the slot until the pending transport finishes and late usage settles once", async () => {
  const pending = Promise.withResolvers<unknown>();
  const started = Promise.withResolvers<void>();
  const a = setup({ transport: async () => { started.resolve(); return pending.promise; } });
  const body = await batch();
  const controller = new AbortController();
  const first = a.post(body, await a.permit(body), controller.signal);
  await started.promise;
  controller.abort();
  await rejected(await first, 409);
  assert.equal(a.store.budget.inspect().dailyMicros, 100_000);
  const second = await a.post(JSON.stringify(await preflight(body)), await a.approve());
  assert.deepEqual(await second.json(), { state: "busy" });
  pending.resolve(complete(reply));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(a.store.budget.inspect().dailyMicros, 6000);
  assert.equal((await a.post(JSON.stringify(await preflight(body)), await a.approve())).status, 200);
});
