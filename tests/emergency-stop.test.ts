import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { createPhotoService } from "../lib/photo/service.ts";
import { adults, batch, complete, eligibility, endpoint, preflight, rejected, reply, setup } from "./mock-photo.ts";

async function interrupted(response: Response, status = 503) {
  await rejected(response, status);
  assert.equal(response.headers.get("x-photo-permission"), "required");
}

test("sitewide stop revokes unused approvals and grants across workers before upload reads", async () => {
  const a = setup();
  const b = setup({ admission: a.store });
  const body = await batch();
  const approval = await a.approve();
  const grant = await b.permit(body);
  a.store.stopped = true;
  await rejected(await b.post(JSON.stringify(adults), eligibility), 503);
  b.store.stopped = false;

  const request = new Request(endpoint, { method: "POST", body,
    headers: { ...grant, origin: b.service.origin, cookie: b.cookie } });
  const expired = await createPhotoService(b.service).POST(request);
  assert.equal(request.bodyUsed, false);
  const stale = await a.post(JSON.stringify(await preflight(body)), approval);
  for (const response of [expired, stale]) {
    await rejected(response);
    assert.equal(response.headers.get("x-photo-session"), "expired");
  }
  assert.equal(b.checks.length + a.sent.length + b.sent.length, 0);
  assert.equal((await b.post(body, await b.permit(body))).status, 200);
  assert.equal(b.sent.length, 2);
});

test("a stop cancels slow request readers even when the site immediately reopens", async () => {
  const a = setup();
  const body = await batch();
  for (const action of ["eligibility", "wrapped"]) {
    const headers = action === "eligibility" ? eligibility : { ...await a.permit(body), "content-type": body.type };
    const waiting = Promise.withResolvers<void>();
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      pull() { waiting.resolve(); },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 });
    const request = new Request(endpoint, { method: "POST", body: stream, duplex: "half",
      headers: { ...headers, origin: a.service.origin, cookie: a.cookie } } as RequestInit);
    const result = createPhotoService(a.service).POST(request);
    await waiting.promise;
    a.store.stopped = true;
    a.store.stopped = false;
    await interrupted(await result);
    assert.equal(cancelled, true);
  }
  assert.equal(a.checks.length + a.sent.length, 0);
  assert.equal(a.store.budget.inspect().runs, 0);
});

test("a rapid stop and restart interrupts challenge, screening and face checks without dispatch", async () => {
  const body = await batch();
  for (const stage of ["verify", "screen", "detectFaces"] as const) {
    const started = Promise.withResolvers<AbortSignal>();
    const a = setup();
    const b = setup({ admission: a.store });
    a.service[stage] = async (_input: unknown, signal: AbortSignal) => {
      started.resolve(signal);
      return new Promise<never>(() => {});
    };
    const result = stage === "verify"
      ? a.post(JSON.stringify(await preflight(body)), await a.approve())
      : a.post(body, await a.permit(body));
    const signal = await started.promise;
    b.store.stopped = true;
    b.store.stopped = false;
    assert.equal(signal.aborted, true);
    await interrupted(await result);
    assert.equal(a.sent.length, 0);
    assert.equal(a.store.budget.inspect().runs, 0);
    // A new approval in this same session confirms the interrupted job released its slot.
    a.service.verify = b.service.verify;
    assert.equal((await a.post(JSON.stringify(await preflight(body)), await a.approve())).status, 200);
  }
});

test("stopped transports retain their slots and holds until late usage is reconciled", async () => {
  const body = await batch();
  for (const cost of [6000, undefined]) {
    const started = Promise.withResolvers<AbortSignal>();
    const pending = Promise.withResolvers<unknown>();
    let calls = 0;
    const a = setup({
      transport: async (_, signal) => { calls++; started.resolve(signal); return pending.promise; },
      verifiedCost: () => cost,
    });
    const b = setup({ admission: a.store });
    const headers = await a.permit(body);
    const result = a.post(body, headers);
    const signal = await started.promise;
    b.store.stopped = true;
    b.store.stopped = false;
    assert.equal(signal.aborted, true);
    await interrupted(await result, 409);
    assert.equal(a.store.budget.inspect().dailyMicros, 100_000);
    const busy = await a.post(JSON.stringify(await preflight(body)), await a.approve());
    assert.deepEqual(await busy.json(), { state: "busy" });
    pending.resolve(complete(reply));
    await setImmediate();
    await rejected(await a.post(body, headers));
    assert.equal(calls, 1);
    assert.equal(a.store.budget.inspect().dailyMicros, cost ?? 100_000);
    assert.equal(a.store.budget.inspect().held, cost === undefined ? 1 : 0);
    assert.equal((await a.post(JSON.stringify(await preflight(body)), await a.approve())).status, 200);
  }
});

test("a stop at settlement withholds the report, charges once and preserves the session quota", async () => {
  const body = await batch();
  const a = setup();
  const b = setup({ admission: a.store, verifiedCost: () => {
    a.store.stopped = true;
    a.store.stopped = false;
    return 6000;
  } });
  await interrupted(await b.post(body, await b.permit(body)));
  assert.equal(b.sent.length, 1);
  assert.equal(a.store.budget.inspect().held, 0);
  assert.equal(a.store.budget.inspect().dailyMicros, 6000);
  for (let i = 0; i < 2; i++) {
    assert.equal((await a.post(body, { ...await b.permit(body), cookie: b.cookie })).status, 200);
  }
  const { GET } = createPhotoService(b.service);
  const status = () => GET(new Request(endpoint, { headers: { cookie: b.cookie } }));
  a.store.stopped = true;
  const paused = status();
  assert.deepEqual(await paused.json(), { vision: false });
  assert.equal(paused.headers.has("set-cookie"), false);
  a.store.stopped = false;
  assert.equal(status().headers.get("set-cookie")?.split(";")[0], b.cookie);
  await rejected(await b.post(JSON.stringify(await preflight(body)), await b.approve()), 429);
  assert.equal(a.store.budget.inspect().dailyMicros, 30_000);
});
