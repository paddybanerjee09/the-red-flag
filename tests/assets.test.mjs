import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const asset = (path) => readFileSync(new URL(`../public/${path}`, import.meta.url));

test("the demo ships the verified Face and EfficientDet-Lite0 models", () => {
  const files = readdirSync(new URL("../public/models/", import.meta.url));
  assert.deepEqual(files.filter(name => /\.(task|tflite)$/.test(name)).sort(), ["efficientdet_lite0.tflite", "face_landmarker.task"]);
  assert.equal(sha256(asset("models/face_landmarker.task")),
    "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff");
  const detector = asset("models/efficientdet_lite0.tflite");
  assert.equal(sha256(detector), "0720bf247bd76e6594ea28fa9c6f7c5242be774818997dbbeffc4da460c723bb");
  const notice = asset("models/efficientdet_lite0.txt").toString("utf8");
  assert.ok(notice.includes(sha256(detector)));
  assert.ok(notice.includes("END OF TERMS AND CONDITIONS"));
});

for (const runtime of ["vision_wasm_internal", "vision_wasm_module_internal"]) {
  for (const extension of ["js", "wasm"]) {
    const name = `${runtime}.${extension}`;
    test(`${name} matches the installed MediaPipe runtime`, () => {
      const installed = new URL(import.meta.resolve(`@mediapipe/tasks-vision/${name}`));
      const local = asset(`wasm/${name}`);
      assert.equal(sha256(local), sha256(readFileSync(installed)));
      if (extension === "wasm") assert.ok(WebAssembly.validate(local));
    });
  }
}
