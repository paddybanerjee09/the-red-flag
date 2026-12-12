import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { VisionClient, type Outcome } from "../lib/vision/client.ts";
import type { Reply } from "../lib/vision/protocol.ts";

const connections = { mesh: [], contours: [], iris: [], skeleton: [] };
const ready = { type: "ready", connections } satisfies Reply;
const result = {
  width: 640, height: 480, brightness: null,
  face: { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] },
  pose: { landmarks: [], worldLandmarks: [] },
  measurements: [], warnings: [],
  timings: { load: 10, face: 2, pose: 3, total: 15 },
};
const complete = { type: "complete", result } satisfies Reply;
const success = { result: { ...result, connections } };

function session(t: TestContext) {
  const workers: FakeWorker[] = [];
  class FakeWorker {
    files: string[] = [];
    terminated = false;
    onmessage!: (event: { data: Reply }) => void;
    onerror!: () => void;
    constructor() { workers.push(this); }
    postMessage(file: File) { this.files.push(file.name); }
    terminate() { this.terminated = true; }
    // Allow late events even after termination to exercise the stale worker guard.
    reply(data: Reply) { this.onmessage({ data }); }
  }

  const previous = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  Object.defineProperty(globalThis, "Worker", { value: FakeWorker, configurable: true });
  const delivered: [number, Outcome][] = [];
  const client = new VisionClient((id, outcome) => delivered.push([id, outcome]));
  t.after(() => {
    client.dispose();
    if (previous) Object.defineProperty(globalThis, "Worker", previous);
    else Reflect.deleteProperty(globalThis, "Worker");
  });
  const submit = (id: number, type = "image/jpeg") =>
    client.analyze(id, new File([], String(id), { type }));
  return { client, submit, workers, delivered };
}

test("five inputs share a single worker and removed queued files never run", t => {
  const { client, submit, workers, delivered } = session(t);
  for (let id = 1; id <= 5; id++) submit(id);
  client.remove(3);
  const [worker] = workers;
  worker.reply(ready);
  assert.deepEqual(worker.files, ["1"]);
  for (const next of ["2", "4", "5"]) {
    const count = worker.files.length;
    worker.reply(complete);
    assert.equal(worker.files.length, count + 1);
    assert.equal(worker.files.at(-1), next);
  }
  worker.reply(complete);
  assert.equal(workers.length, 1);
  assert.deepEqual(delivered, [1, 2, 4, 5].map(id => [id, success]));
});

test("replacing a running file discards its result before dispatching its replacement", t => {
  const { client, submit, workers, delivered } = session(t);
  submit(1);
  client.remove(1);
  submit(2);
  workers[0].reply(ready);
  assert.deepEqual(workers[0].files, ["1"]);
  workers[0].reply(complete);
  assert.deepEqual(delivered, []);
  assert.deepEqual(workers[0].files, ["1", "2"]);
  workers[0].reply(complete);
  assert.deepEqual(delivered, [[2, success]]);
});

test("clearing terminates the worker, drops its queue and isolates the next session", t => {
  const { client, submit, workers, delivered } = session(t);
  submit(1);
  submit(2);
  const [old] = workers;
  client.dispose();
  assert.equal(old.terminated, true);
  submit(3);
  workers[1].reply(ready);
  old.reply(complete);
  old.onerror();
  assert.deepEqual(old.files, ["1"]);
  assert.deepEqual(workers[1].files, ["3"]);
  assert.deepEqual(delivered, []);
  workers[1].reply(complete);
  assert.deepEqual(delivered, [[3, success]]);
});

test("fatal initialization failure reports every pending file and retry uses a fresh worker", t => {
  const { submit, workers, delivered } = session(t);
  submit(1);
  submit(2);
  workers[0].reply({ type: "error", fatal: true, message: "load failed" });
  assert.equal(workers[0].terminated, true);
  assert.deepEqual(delivered, [[1, { error: "load failed" }], [2, { error: "load failed" }]]);
  submit(3);
  workers[1].reply(ready);
  workers[1].reply(complete);
  assert.deepEqual(delivered[2], [3, success]);
});

test("a corrupt file leaves the queue and retry usable on the same worker", t => {
  const { submit, workers, delivered } = session(t);
  submit(1);
  submit(2);
  workers[0].reply({ type: "error", fatal: false, message: "decode failed" });
  assert.deepEqual(workers[0].files, ["1", "2"]);
  workers[0].reply(ready);
  workers[0].reply(complete);
  submit(3);
  workers[0].reply(complete);
  assert.equal(workers.length, 1);
  assert.deepEqual(delivered, [[1, { error: "decode failed" }], [2, success], [3, success]]);
});

test("unsupported images are rejected before worker startup", t => {
  const { submit, workers, delivered } = session(t);
  submit(1, "image/gif");
  assert.equal(workers.length, 0);
  assert.ok("error" in delivered[0][1]);
});
