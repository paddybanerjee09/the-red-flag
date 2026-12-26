import assert from "node:assert/strict";
import { normalizePhoto } from "../lib/photo/normalize.ts";
import { maxBatchBytes, recheckBatch } from "./face-recheck.mjs";

// The browser has closed. Only the approved fixture set can reach this diagnostic.
// Time PNG preparation separately from the single ten-second face-check budget.
async function compare({ name, photos }) {
  const pngs = [];
  let remaining = maxBatchBytes;
  try {
    const started = performance.now();
    for (const { buffer, mimeType } of photos) {
      const png = await normalizePhoto(buffer, mimeType, remaining);
      assert.ok(png, "Fixture normalization failed");
      pngs.push(png);
      remaining -= png.length;
    }
    const normalization = Math.round(performance.now() - started);
    const result = await recheckBatch(process.env.FACE_RECHECK_PYTHON, pngs, photos);
    const timing = name + " | prepare " + normalization + "ms | recheck " + Math.round(result.elapsed) + "ms";
    if (name === "blank") {
      assert.equal(result.issue, "no-face");
      assert.equal(result.photo, 1);
      console.log(timing, "| no face, withheld");
      return;
    }
    assert.ok(result.checks, "Rejected photo " + result.photo + " (" + result.issue + ")");
    const min = Math.min(...result.checks.map(check => check.iou));
    let framing = 0, light = 0;
    for (const [i, { cues }] of result.checks.entries()) {
      const { browser } = photos[i];
      if (browser.framing === cues.framing) framing++;
      if (browser.brightness === cues.brightness) light++;
      assert.equal(cues.expression, "unknown");
      assert.ok(!Object.hasOwn(cues, "pose"));
    }
    // Emit aggregate measurements only, never coordinates, cue text or pixels.
    console.log(timing, "| accepted", photos.length, "| min IoU", min.toFixed(3),
      "| same framing", framing, "| same light", light);
  } finally {
    for (const png of pngs) png.fill(0);
  }
}

export async function compareBatches(batches) {
  assert.deepEqual(batches.map(batch => batch.name), ["one", "five", "group", "tilt", "rotated", "blank"]);
  const failures = [];
  for (const batch of batches) {
    try { await compare(batch); }
    catch (error) {
      failures.push(batch.name);
      console.error(batch.name, error.message);
    }
  }
  assert.deepEqual(failures, [], "Isolated comparison failed");
  console.log("All six isolated Python comparisons passed.");
}
