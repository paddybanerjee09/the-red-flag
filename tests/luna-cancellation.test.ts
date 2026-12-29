import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import { createOfflineLunaAdapter } from "../lib/photo/luna-adapter.ts";
import { batch, complete, rejected, reply, setup } from "./mock-photo.ts";

const noNetwork = async () => { throw new Error("Unexpected network request"); };

for (const reason of ["caller cancellation", "generation timeout", "sitewide stop"]) {
  test("offline SDK aborts once on " + reason + " and never delivers a report", async t => {
    const network = t.mock.method(globalThis, "fetch", noNetwork);
    const caller = new AbortController();
    const deadline = new AbortController();
    if (reason === "generation timeout") {
      const timeout = AbortSignal.timeout.bind(AbortSignal);
      t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 60_000 ? deadline.signal : timeout(ms));
    }

    const started = Promise.withResolvers<AbortSignal>();
    const pending = Promise.withResolvers<Response>();
    const send = t.mock.fn(async (request: { signal: AbortSignal }) => {
      started.resolve(request.signal);
      return pending.promise;
    });
    const client = setup(createOfflineLunaAdapter(send));
    const body = await batch();
    const grant = await client.permit(body);
    const result = client.post(body, grant, caller.signal);
    const signal = await started.promise;
    assert.equal(signal.aborted, false);
    if (reason === "generation timeout") deadline.abort(new DOMException("Timed out", "TimeoutError"));
    else if (reason === "caller cancellation") caller.abort();
    else {
      client.store.stopped = true;
      client.store.stopped = false;
    }

    assert.equal(signal.aborted, true);
    const response = await result;
    await rejected(response, 409);
    assert.equal(response.headers.get("x-photo-permission"), reason === "sitewide stop" ? "required" : null);
    assert.equal(client.store.budget.inspect().held, 1);
    assert.equal(client.store.budget.inspect().dailyMicros, 100_000);

    // The stopped request has already returned. Even an uncooperative transport cannot reopen it.
    if (reason === "sitewide stop") {
      pending.resolve(Response.json({ ...complete(reply), model: "gpt-6-luna",
        usage: { input_tokens: 8000, output_tokens: 2000, total_tokens: 10000 } }));
    } else {
      pending.reject(new DOMException("Aborted", "AbortError"));
    }
    await setImmediate();
    await rejected(await client.post(body, grant));
    assert.equal(send.mock.callCount(), 1);
    assert.equal(network.mock.callCount(), 0);
    assert.equal(client.store.budget.inspect().held, reason === "sitewide stop" ? 0 : 1);
    assert.equal(client.store.budget.inspect().dailyMicros, reason === "sitewide stop" ? 2000 : 100_000);
  });
}

test("a stop before upload prevents SDK dispatch and cannot be undone by resuming", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  const send = t.mock.fn(noNetwork);
  const client = setup(createOfflineLunaAdapter(send));
  const body = await batch();
  const grant = await client.permit(body);
  client.store.stopped = true;
  await rejected(await client.post(body, grant), 503);
  client.store.stopped = false;
  await rejected(await client.post(body, grant));
  assert.equal(client.store.budget.inspect().runs, 0);
  assert.equal(send.mock.callCount(), 0);
  assert.equal(network.mock.callCount(), 0);
});
