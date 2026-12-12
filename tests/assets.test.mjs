import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const asset = (path) => readFileSync(new URL(`../public/${path}`, import.meta.url));

// Update these digests only after verifying the contents of a new model archive.
const models = {
  "face_landmarker.task": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
  "pose_landmarker_full.task": "5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1",
};

for (const [name, digest] of Object.entries(models)) {
  test(`${name} matches the verified archive`, () => {
    assert.equal(sha256(asset(`models/${name}`)), digest);
  });
}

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
