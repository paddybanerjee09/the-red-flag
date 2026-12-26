import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { PassThrough } from "node:stream";
import test from "node:test";
import { createPersonalDetector } from "../lib/photo/personal-vision.mjs";
import { comparePhoto, detectBatch, recheckBatch } from "./face-recheck.mjs";

const face = { region: { x: 0, y: 0, width: 0.5, height: 0.5 }, featuresVisible: true, expression: "smile" };
const small = { ...face, region: { ...face.region, x: 0.75, width: 0.1 }, featuresVisible: false };
const frame = { width: 384, framing: "landscape", brightness: "medium", faces: [face] };
const chosen = { browser: frame, selected: 0 };
const group = { ...frame, faces: [small, face] };
const second = { browser: group, selected: 1 };
const half = { ...face, region: { ...face.region, width: 0.25 } };

test("the selected face must independently clear width, in-frame features and the exact overlap boundary", () => {
  const check = changed => comparePhoto(chosen, { ...frame, ...changed });
  assert.equal(check({ faces: [half] }).iou, 0.5);
  assert.equal(check({ width: 383, faces: [half] }).issue, "quality");
  assert.equal(check({ faces: [{ ...face, featuresVisible: false }] }).issue, "quality");
  const narrow = { ...face, region: { ...face.region, width: 0.249 } };
  assert.equal(check({ width: 1000, faces: [narrow] }).issue, "selection");
  assert.equal(comparePhoto({ ...second, selected: 0 }, group).issue, "quality");
});

test("counts include bystanders, geometric matches ignore ordering and ambiguity stops before quality filtering", () => {
  assert.equal(comparePhoto(second, frame).issue, "count");
  assert.equal(comparePhoto(second, { ...group, faces: [face, small] }).iou, 1);
  assert.equal(comparePhoto(second, { ...group, faces: [face, { ...half, featuresVisible: false }] }).issue, "selection");
  assert.equal(comparePhoto({ ...second, selected: null }, group).issue, "selection");
  const seven = { ...group, faces: Array(7).fill(face) };
  assert.equal(comparePhoto({ browser: seven, selected: 1 }, seven).issue, "overflow");
  const empty = { ...frame, faces: [] };
  assert.equal(comparePhoto({ browser: empty, selected: null }, empty).issue, "no-face");
});

test("framing and light come from the recheck, expressions require agreement and pose stays out", () => {
  const server = { ...frame, framing: "square", brightness: "low" };
  assert.deepEqual(comparePhoto(chosen, server).cues, { framing: "square", brightness: "low", expression: "smile" });
  for (const expression of ["unknown", "one eye closed"]) {
    assert.equal(comparePhoto(chosen, { ...frame, faces: [{ ...face, expression }] }).cues.expression, "unknown");
  }
  assert.equal(comparePhoto(chosen, { ...server, pose: "raised hand" }).issue, "invalid");
});

function fake(output, error = null) {
  const calls = [];
  const launch = (python, args, options, done) => {
    const stdin = new PassThrough();
    const chunks = [];
    calls.push({ python, args, options, chunks });
    stdin.on("data", chunk => chunks.push(chunk));
    stdin.on("end", () => done(error, output));
    return { stdin };
  };
  return { launch, calls };
}

const bytes = Buffer.from([10, 20, 30]);

test("five photos use one bounded launch with a count, PNG lengths and pixels only", async () => {
  const { launch, calls } = fake(JSON.stringify(Array(5).fill(frame)));
  const result = await recheckBatch(process.execPath, Array(5).fill(bytes), Array(5).fill(chosen), launch);
  assert.equal(result.checks.length, 5);
  assert.equal(calls.length, 1);
  const [{ options, chunks, args }] = calls;
  assert.equal(options.timeout, 10_000);
  assert.equal(options.killSignal, "SIGKILL");
  assert.equal(options.windowsHide, true);
  assert.equal(args.length, 3);
  assert.deepEqual([...Buffer.concat(chunks)], [5, ...Array(5).fill([0, 0, 0, 3, 10, 20, 30]).flat()]);
});

test("a failure on photo two withholds the entire batch without a second process", async () => {
  const { launch, calls } = fake(JSON.stringify([frame, group]));
  const result = await recheckBatch(process.execPath, [bytes, bytes], [chosen, chosen], launch);
  assert.equal(result.issue, "count");
  assert.equal(result.photo, 2);
  assert.equal(result.checks, undefined);
  assert.equal(calls.length, 1);
});

test("the face worker admits exactly 60 MiB combined and blocks the next byte before launch", async () => {
  const budget = 60 * 1024 * 1024;
  const block = Buffer.alloc(budget / 5);
  const images = Array(5).fill(block);
  const selections = Array(5).fill(chosen);
  let calls = 0;
  const launch = () => { calls++; throw Error("Reached isolated worker"); };
  await assert.rejects(recheckBatch(process.execPath, images, selections, launch), /Reached isolated worker/);
  images[4] = Buffer.alloc(block.length + 1);
  await assert.rejects(recheckBatch(process.execPath, images, selections, launch), /Invalid comparison/);
  assert.equal(calls, 1);
});

test("bad batch sizes are refused before launch", async () => {
  const { launch, calls } = fake("");
  for (const images of [[], Array(1), [Buffer.alloc(0)], Array(6).fill(bytes)]) {
    await assert.rejects(recheckBatch(process.execPath, images, images.map(() => chosen), launch), /Invalid comparison/);
  }
  await assert.rejects(recheckBatch(process.execPath, [bytes], [], launch), /Invalid comparison/);
  assert.equal(calls.length, 0);
});

test("timeouts, crashes, extra fields, invalid face regions and partial process responses fail closed", async () => {
  for (const [reply, error] of [
    ["", { killed: true }], ["", { code: 1 }], ["bad JSON"], ["[]"],
    [JSON.stringify([frame, frame])], [JSON.stringify([{ ...frame, points: [] }])],
    [JSON.stringify([{ ...frame, faces: [{ ...face, region: { ...face.region, y: 2 } }] }])],
    [JSON.stringify([{ ...frame, faces: [{ ...face, expression: "unrecognized" }] }])],
  ]) {
    const { launch, calls } = fake(reply, error);
    await assert.rejects(recheckBatch(process.execPath, [bytes], [chosen], launch),
      error?.killed ? /10 s cap/ : error ? /process failed/ : /Invalid face process/);
    assert.equal(calls.length, 1);
  }
});

test("preloading launches with an empty pipe and releases the ordered inputs once, only for an explicit pass", async () => {
  const { launch, calls } = fake(JSON.stringify([frame, frame]));
  const gate = Promise.withResolvers();
  const pending = recheckBatch(process.execPath, [bytes, bytes], [chosen, chosen], launch, () => gate.promise);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].args.at(-1), "--preload");
  assert.equal(calls[0].options.timeout, 10_000);
  assert.deepEqual(calls[0].chunks, []);
  gate.resolve(true);
  assert.equal((await pending).checks.length, 2);
  assert.equal(calls.length, 1);
  assert.deepEqual([...Buffer.concat(calls[0].chunks)], [2, 0, 0, 0, 3, 10, 20, 30, 0, 0, 0, 3, 10, 20, 30]);
});

test("only a true final verdict can release bytes, and cancellation kills the waiting process", async () => {
  for (const check of [() => false, () => undefined, () => "yes", () => { throw Error("Cancelled"); }]) {
    const stdin = new PassThrough();
    let kills = 0;
    const launch = (_python, _args, _options, done) => ({
      stdin,
      kill(signal) {
        assert.equal(signal, "SIGKILL");
        kills++;
        done({ killed: true });
      },
    });
    await assert.rejects(recheckBatch(process.execPath, [bytes], [chosen], launch, check), /blocked|Cancelled/);
    assert.equal(stdin.destroyed, true);
    assert.equal(stdin.readableLength, 0);
    assert.equal(kills, 1);
  }
});

test("a late clearance cannot write after timeout or premature worker exit", async () => {
  for (const earlyExit of [true, false]) {
    let close;
    const gate = Promise.withResolvers();
    const stdin = new PassThrough();
    const launch = (_python, _args, _options, done) => {
      close = done;
      return { stdin };
    };
    const pending = recheckBatch(process.execPath, [bytes], [chosen], launch, () => gate.promise);
    close(earlyExit ? null : { killed: true }, JSON.stringify([frame]));
    await assert.rejects(pending, earlyExit ? /Premature/ : /10 s cap/);
    gate.resolve(true);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stdin.readableLength, 0);
    assert.equal(stdin.writableEnded, false);
  }
});

test("the private detector requires a configured local virtual environment", () => {
  for (const python of [undefined, "", "python", "../bin/python3", "//host/share/bin/python", process.execPath]) {
    assert.throws(() => createPersonalDetector(python), /local Python virtual environment/);
  }
});

test("a bound batch uses isolated Python with an allowlisted environment and no launch on prior cancellation", async () => {
  const row = { ...frame, digest: createHash("sha256").update(bytes).digest("hex") };
  const { calls, launch } = fake(JSON.stringify([row]));
  const detect = signal => detectBatch(process.execPath, [bytes], signal, launch);
  await assert.rejects(detect(undefined), /Missing cancellation/);
  await assert.rejects(detect(AbortSignal.abort()), { name: "AbortError" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await detect(new AbortController().signal), [row]);
  assert.equal(calls.length, 1);
  const [{ args, options }] = calls;
  assert.deepEqual(args, ["-I", "-B", args[2], "--bind"]);
  assert.equal(args[2].replaceAll("\\", "/").endsWith("/lib/photo/face_recheck.py"), true);
  assert.deepEqual(Object.keys(options.env).sort(), [
    "MPLCONFIGDIR", "OPENBLAS_NUM_THREADS", "SystemRoot", "TEMP", "TMP", "TMPDIR",
  ]);
  assert.equal(options.maxBuffer, 32768);
  assert.equal(options.timeout, 10_000);
});

test("bound observations reject changed order, missing digests and extra detector data", async () => {
  const images = [bytes, Buffer.from([1, 2])];
  const [first, last] = images.map(png => ({ ...frame, digest: createHash("sha256").update(png).digest("hex") }));
  for (const bad of [[last, first], [first, frame], [first, { ...last, raw: [] }], [first, null]]) {
    const { launch, calls } = fake(JSON.stringify(bad));
    await assert.rejects(detectBatch(process.execPath, images, new AbortController().signal, launch),
      /Invalid face process/);
    assert.equal(calls.length, 1);
  }
});
