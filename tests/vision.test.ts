import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import test, { type TestContext } from "node:test";
import { checkPhoto, PhotoWorkers, type PhotoCheck } from "../lib/vision/client.ts";

const file = new File(["fixture"], "frame.png", { type: "image/png" });
const photoId = "75e3affb-cb29-4d08-8782-ace2024300a1";
const region = { x: 0.1, y: 0.1, width: 0.25, height: 0.4 };
const face = { region };
const faceReply = { photoId, width: 384, eligibility: "allowed", framing: "portrait", brightness: "medium", faces: [face], people: [] };
const detected = { photoId, source: "mediapipe", width: 384, framing: "portrait", brightness: "medium", faces: [face], people: [] };

type Request = { kind: "face"; file: File; photoId: string };
class StubWorker {
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  onmessageerror?: () => void;
  stopped = false;
  reply(data: unknown) { this.onmessage?.({ data }); }
  terminate() { this.stopped = true; }
}

function mockWorkers(t: TestContext) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  const workers: StubWorker[] = [];
  const requests: Request[] = [];
  const fixture = { send: (worker: StubWorker, request: Request) => {
    worker.reply({ ...faceReply, photoId: request.photoId });
  } };
  class Worker extends StubWorker {
    postMessage(request: Request) {
      workers.push(this);
      requests.push(request);
      fixture.send(this, request);
    }
  }
  Object.defineProperty(globalThis, "Worker", { configurable: true, value: Worker });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "Worker", descriptor);
    else Reflect.deleteProperty(globalThis, "Worker");
    assert.ok(workers.every(worker => worker.stopped));
  });
  return {
    workers, requests, fixture,
    run(response: unknown) {
      fixture.send = worker => worker.reply(response);
      return checkPhoto(file, photoId, new AbortController().signal);
    },
  };
}

function options(check: PhotoCheck) {
  assert.equal(check.status, "ready");
  return check.faces;
}

test("rejects invalid files and pre-cancellation before starting a worker", async t => {
  const { workers } = mockWorkers(t);
  const signal = new AbortController().signal;
  for (const bad of [new File([], "empty.png", { type: "image/png" }),
    new File(["x"], "frame.txt", { type: "text/plain" }),
    new File([new Uint8Array(12 * 1024 * 1024 + 1)], "huge.jpg", { type: "image/jpeg" })]) {
    assert.deepEqual(await checkPhoto(bad, photoId, signal), { status: "error", reason: "technical" });
  }
  await assert.rejects(checkPhoto(file, photoId, AbortSignal.abort()), { name: "AbortError" });
  assert.equal(workers.length, 0);
});

test("a 12 MiB original reaches the local face check", async t => {
  const { requests } = mockWorkers(t);
  const large = new File([new Uint8Array(12 * 1024 * 1024)], "large.jpg", { type: "image/jpeg" });
  assert.equal((await checkPhoto(large, photoId, new AbortController().signal)).status, "ready");
  assert.deepEqual(requests.map(request => request.kind), ["face"]);
});

test("a single worker returns boxes only, even for small faces", async t => {
  const { run, requests } = mockWorkers(t);
  assert.deepEqual(await run(detected), { status: "ready", framing: "portrait", brightness: "medium", faces: [face], people: [] });
  assert.deepEqual(requests, [{ kind: "face", file, photoId }]);
  assert.deepEqual(options(await run({ ...detected, width: 20 })), [face]);
});

test("blank frames are blocked while misses, person-only frames and seven faces permit a manual point", async t => {
  const { run } = mockWorkers(t);
  assert.deepEqual(await run({ ...detected, source: "blank", faces: [] }), { status: "error", reason: "empty" });
  for (const reply of [faceReply, detected]) {
    assert.deepEqual(await run({ ...reply, faces: [] }),
      { status: "ready", framing: "portrait", brightness: "medium", faces: [], people: [] });
    assert.deepEqual(await run({ ...reply, faces: [], people: [region] }),
      { status: "ready", framing: "portrait", brightness: "medium", faces: [], people: [region] });
    assert.deepEqual(await run({ ...reply, faces: Array(7).fill(face) }),
      { status: "ready", framing: "portrait", brightness: "medium", faces: [], people: [] });
  }
});

test("permission failures cannot use the manual fallback", async t => {
  const { run } = mockWorkers(t);
  for (const eligibility of ["blocked", "uncertain"]) {
    assert.deepEqual(await run({ ...faceReply, eligibility, faces: [] }), { status: "error", reason: "permission" });
  }
});

test("preserves the order of two to six suggestions", async t => {
  const { run } = mockWorkers(t);
  for (let count = 2; count <= 6; count++) {
    const faces = Array.from({ length: count }, (_, i) => ({ region: { ...region, x: i / 6, width: 0.125 } }));
    assert.deepEqual(options(await run({ ...faceReply, faces })), faces);
  }
});

test("malformed worker messages and excess data are rejected", async t => {
  const { run } = mockWorkers(t);
  for (const data of [null, {}, { ...faceReply, width: 2049 }, { ...faceReply, width: 1.5 },
    { ...faceReply, brightness: "dim" }, { ...faceReply, framing: "angled" }, { ...faceReply, eligibility: "other" },
    { ...faceReply, people: null }, { ...detected, people: Array(1) }, { ...detected, faces: Array(8).fill(face) },
    ...[null, face, { ...region, width: 0 }, { ...region, x: NaN }, { ...region, y: -1 }, { ...region, score: 1 }]
      .map(person => ({ ...detected, people: [person] })),
    { ...faceReply, faces: null }, { ...faceReply, faces: Array(1) }, { ...detected, source: "other" },
    { ...detected, source: "blank" }, { ...detected, source: "blank", faces: [], people: [region] },
    ...[{ region: { ...region, x: 0.9 } }, { region: { ...region, height: 0 } },
      { mesh: [] }, { expression: "smile" }].map(changes => ({ ...detected, faces: [{ ...face, ...changes }] }))]) {
    assert.deepEqual(await run(data), { status: "error", reason: "technical" });
  }
});

test("ignores replaced photo IDs and closes cancelled workers", async t => {
  const { workers, fixture } = mockWorkers(t);
  fixture.send = worker => worker.reply({ photoId: "previous" });
  const started = checkPhoto(file, photoId, new AbortController().signal);
  await setImmediate();
  assert.equal(workers[0].stopped, false);
  workers[0].reply(faceReply);
  assert.deepEqual(options(await started), [face]);
  assert.ok(workers[0].stopped);
  const controller = new AbortController();
  const pending = checkPhoto(file, photoId, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.ok(workers[1].stopped);
});

test("a local batch reuses one worker for all five photos and closes it afterwards", async t => {
  const { workers, requests } = mockWorkers(t);
  const batch = new PhotoWorkers();
  const signal = new AbortController().signal;
  try {
    for (let i = 0; i < 5; i++) {
      assert.deepEqual(options(await checkPhoto(file, String(i), signal, batch)), [face]);
    }
    assert.deepEqual(requests.map(request => request.kind), Array(5).fill("face"));
    assert.equal(new Set(workers).size, 1);
    assert.ok(!workers[0].stopped);
  } finally {
    batch.close();
  }
  assert.ok(workers[0].stopped);
});

test("a five-second stall releases the worker and requires an explicit recheck", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { fixture, workers } = mockWorkers(t);
  const batch = new PhotoWorkers();
  const signal = new AbortController().signal;
  try {
    fixture.send = () => {};
    const pending = checkPhoto(file, photoId, signal, batch);
    t.mock.timers.tick(4999);
    await setImmediate();
    assert.equal(workers[0].stopped, false);
    t.mock.timers.tick(1);
    assert.deepEqual(await pending, { status: "error", reason: "technical" });
    assert.equal(workers[0].stopped, true);
    fixture.send = worker => worker.reply(detected);
    assert.deepEqual(options(await checkPhoto(file, photoId, signal, batch)), [face]);
    assert.notEqual(workers[0], workers[1]);
  } finally {
    batch.close();
  }
});

test("an unavailable worker never falls back to an unchecked tap", async t => {
  const { fixture } = mockWorkers(t);
  for (const fail of [(worker: StubWorker) => worker.onerror?.(), (worker: StubWorker) => worker.onmessageerror?.(),
    () => { throw new Error("Simulated load failure"); },
    (worker: StubWorker) => worker.reply({ photoId, source: "unavailable" })]) {
    fixture.send = fail;
    assert.deepEqual(await checkPhoto(file, photoId, new AbortController().signal), { status: "error", reason: "technical" });
  }
});

test("a longer finite local detector deadline is confined to the private evaluator", () => {
  assert.equal(new PhotoWorkers().timeoutMs, 5_000);
  assert.equal(new PhotoWorkers("evaluation").timeoutMs, 25_000);
});
