import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { PassThrough } from "node:stream";
import test from "node:test";
import { detectBatch } from "./face-recheck.mjs";
import { book, frame, picks, region } from "./luna-fixtures.ts";
import { allow, batch, complete, setup } from "./mock-photo.ts";

const face = { region, expression: "smile", featuresVisible: true };
const observe = png => ({
  digest: createHash("sha256").update(png).digest("hex"),
  width: png.readUInt32BE(16), framing: "landscape", brightness: "high", faces: [face],
});
const second = { ...frame, photoId: randomUUID() };

test("all screens precede one face batch, only framing and light reach generation for automatic selections", async () => {
  const body = await batch([frame, second]);
  const order = [];
  const calls = [];
  const { post, permit } = setup({
    screen: async input => {
      order.push(input.kind + " " + input.stage + " " + input.photo);
      return allow(input);
    },
    detectBatch: async images => {
      order.push("batch");
      const first = { ...observe(images[0]), faces: [{ ...face, region: { ...region, width: 96 / 520 } }] };
      return [first, { ...observe(images[1]), faces: [{ ...face, expression: "one eye closed" }] }];
    },
    transport: async request => {
      if (request.text.format.name === "wrapped_review") {
        order.push("editor");
        assert.equal(request.input[0].content.length, 1);
        return complete({ edits: [] });
      }
      order.push("writer");
      calls.push(...request.input[0].content.slice(1).filter(item => item.type === "input_text")
        .map(item => JSON.parse(item.text)));
      return complete({ observations: [book, { ...book, photo: 2 }], report: picks });
    },
  });
  const result = await post(body, await permit(body));
  assert.equal(result.status, 200);
  assert.deepEqual(order, [
    "specialist original 1", "specialist original 2", "specialist normalized 1", "specialist normalized 2",
    "general normalized 1", "general normalized 2", "batch", "writer", "editor",
  ]);
  assert.deepEqual(calls, [1, 2].map(photo => ({
    photo, framing: "landscape", brightness: "high",
  })));
});

test("a denial or changed bytes in the last screen withhold every image from the detector", async () => {
  const body = await batch([frame, second]);
  for (const cause of ["block", "mutation"]) {
    let previous;
    let calls = 0;
    const { post, permit, sent } = setup({
      screen: async input => {
        if (input.kind === "general") {
          if (input.photo === 1) previous = input.bytes;
          else if (cause === "mutation") previous[0] ^= 1;
          else return { ...allow(input), verdict: "block" };
        }
        return allow(input);
      },
      detectBatch: async () => { calls++; return []; },
    });
    assert.equal((await post(body, await permit(body))).status, 422);
    assert.equal(calls, 0);
    assert.equal(sent.length, 0);
  }
});

test("the bound face check rejects mismatched images, weak or ambiguous selections and malformed rows", async () => {
  const checks = [
    row => ({ ...row, digest: "wrong" }),
    row => ({ ...row, width: 500 }),
    row => ({ ...row, framing: "portrait" }),
    row => ({ ...row, pose: "raised hand" }),
    row => ({ ...row, faces: [{ ...face, region: { ...region, width: 95 / 520 } }] }),
    row => ({ ...row, faces: [{ ...face, featuresVisible: false }] }),
    row => ({ ...row, faces: [{ ...face, expression: "surprised" }] }),
    row => ({ ...row, faces: [{ ...face, region: { ...region, x: 0.5 } }] }),
    row => ({ ...row, faces: [] }),
  ];
  const one = await batch();
  const two = await batch([{ ...frame, faces: 2 }]);
  const ambiguous = row => ({ ...row, faces: [face, { ...face, featuresVisible: false }] });
  for (const [body, change] of [...checks.map(check => [one, check]), [two, ambiguous]]) {
    const { post, permit, sent } = setup({ detectBatch: async images => [change(observe(images[0]))] });
    const failure = await post(body, await permit(body));
    assert.equal(failure.status, 422);
    assert.deepEqual(await failure.json(), { state: "rejected", photo: 1, reason: "selection" });
    assert.equal(sent.length, 0);
  }
});

test("one bad result after a good face rejects the exact photo without retry or fallback", async () => {
  const body = await batch([frame, second]);
  let calls = 0;
  const { post, permit, sent } = setup({
    detectBatch: async images => {
      calls++;
      return [observe(images[0]), observe(images[0])];
    },
  });
  const result = await post(body, await permit(body));
  assert.equal(result.status, 422);
  assert.deepEqual(await result.json(), { state: "rejected", photo: 2, reason: "selection" });
  assert.equal(calls, 1);
  assert.equal(sent.length, 0);
});

test("stopping during the batch aborts the process and withholds an unfinished report", async () => {
  const body = await batch();
  const stop = new AbortController();
  let kills = 0;
  const launch = (_python, args, options, done) => {
    assert.equal(args.at(-1), "--bind");
    assert.equal(options.timeout, 10_000);
    const stdin = new PassThrough();
    stdin.resume();
    stdin.once("end", () => stop.abort());
    return { stdin, kill(signal) { assert.equal(signal, "SIGKILL"); kills++; done({ killed: true }); } };
  };
  const { post, permit, sent } = setup({
    detectBatch: (images, signal) => detectBatch(process.execPath, images, signal, launch),
  });
  const result = await post(body, await permit(body), stop.signal);
  assert.equal(result.status, 422);
  assert.equal(kills, 1);
  assert.equal(sent.length, 0);
});
