import assert from "node:assert/strict";
import test from "node:test";
import { analyzeFrames } from "../lib/vision/client.ts";

const file = new File(["fixture"], "frame.png", { type: "image/png" });

test("vision rejects invalid selections and cancellation before starting a worker", async () => {
  const signal = new AbortController().signal;
  for (const files of [[], Array(6).fill(file), [new File([], "empty.png", { type: "image/png" })],
    [new File(["fixture"], "frame.txt", { type: "text/plain" })]]) {
    await assert.rejects(analyzeFrames(files, signal), /Invalid photo selection/);
  }
  await assert.rejects(analyzeFrames([file], AbortSignal.abort()), { name: "AbortError" });
});

test("vision uses one worker per batch and releases it on success, failure and cancellation", async t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  const workers: StubWorker[] = [];
  class StubWorker {
    onmessage?: (event: { data: unknown }) => void;
    stopped = false;
    postMessage(files: File[]) {
      assert.deepEqual(files, [file, file]);
      workers.push(this);
    }
    terminate() { this.stopped = true; }
  }
  Object.defineProperty(globalThis, "Worker", { configurable: true, value: StubWorker });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "Worker", descriptor);
    else Reflect.deleteProperty(globalThis, "Worker");
  });

  const controller = new AbortController();
  const start = () => analyzeFrames([file, file], controller.signal);
  const empty = { faces: 0, poses: 0, framing: "square", brightness: "low" };
  const pair = { faces: 2, poses: 1, framing: "portrait", brightness: "medium" };
  const pending = start();
  assert.equal(workers.length, 1);
  workers[0].onmessage?.({ data: [empty, pair] });
  assert.deepEqual(await pending, [empty, pair]);
  assert.ok(workers[0].stopped);

  for (const data of [null, [pair], [empty, { ...pair, poses: 3 }]]) {
    const failed = start();
    const worker = workers.at(-1)!;
    worker.onmessage?.({ data });
    await assert.rejects(failed, /Local image analysis failed/);
    assert.ok(worker.stopped);
  }

  const cancelled = start();
  controller.abort();
  await assert.rejects(cancelled, { name: "AbortError" });
  assert.ok(workers.at(-1)?.stopped);
});
