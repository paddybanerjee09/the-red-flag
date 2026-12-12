import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregate } from "../lib/vision/aggregation.ts";
import { measure } from "../lib/vision/measurements.ts";
import { headAngles, isVisible, validate } from "../lib/vision/validation.ts";
import type { Detection } from "../lib/vision/types.ts";

function fixture(): Detection {
  const p = (x: number, y: number, visibility = 1) => ({ x, y, z: 0, visibility });
  const face = Array.from({ length: 478 }, () => p(0.5, 0.25, 0));
  face[234] = p(0.25, 0.25, 0);
  face[454] = p(0.75, 0.25, 0);
  face[10] = p(0.5, 0.125);
  face[152] = p(0.5, 0.375);
  face[468] = p(0.375, 0.25);
  face[473] = p(0.625, 0.25);
  const pose = Array.from({ length: 33 }, () => p(0.5, 0.25));
  pose[11] = p(0.375, 0.5);
  pose[12] = p(0.625, 0.5);
  pose[13] = p(0.25, 0.5);
  pose[15] = p(0.25, 0.75);
  pose[23] = p(0.375, 0.75);
  pose[24] = p(0.625, 0.75);
  pose[27] = p(0.25, 0.95);
  pose[28] = p(0.75, 0.95);
  const scores = { mouthSmileLeft: 0.25, mouthSmileRight: 0.75, browInnerUp: 0,
    eyeSquintLeft: 0.5, eyeSquintRight: 1, jawOpen: 0.25 };
  const categories = Object.entries(scores).map(([categoryName, score], index) =>
    ({ categoryName, score, index, displayName: "" }));
  return {
    width: 800, height: 400, brightness: 120,
    face: {
      faceLandmarks: [face],
      faceBlendshapes: [{ categories, headIndex: 0, headName: "" }],
      facialTransformationMatrixes: [{
        rows: 4, columns: 4, data: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1],
      }],
    },
    pose: { landmarks: [pose], worldLandmarks: [] },
  };
}

const metrics = (d: Detection) => Object.fromEntries(measure(d).map(m => [m.id, m]));

test("geometry, coefficients and normalized line endpoints agree on a wide frame", () => {
  const d = fixture();
  const m = metrics(d);
  assert.deepEqual(validate(d), []);
  assert.equal(Object.keys(m).length, 19);
  assert.equal(m.faceWidth.value, 0.5);
  assert.equal(m.faceHeight.value, 0.25);
  assert.equal(m.eyeSeparation.value, 0.5);
  assert.equal(m.cheekAsymmetry.value, 0);
  assert.equal(m.smile.value, 0.5);
  assert.equal(m.smileAsymmetry.value, 0.5);
  assert.equal(m.squint.value, 0.75);
  assert.equal(m.browLift.value, 0);
  assert.equal(m.mouthOpen.value, 0.25);
  assert.equal(m.stanceWidth.value, 2);
  assert.equal(m.headOffset.value, 0);
  assert.equal(m.elbowLeft.value, 90);
  assert.equal(m.elbowRight.value, null);
  assert.deepEqual(m.elbowLeft.points.map(p => p.index), [11, 13, 15]);
  assert.deepEqual(m.torsoTilt.lines, [[{ x: 0.5, y: 0.75 }, { x: 0.5, y: 0.5 }]]);
  d.pose.landmarks[0][12].y = 1;
  assert.equal(metrics(d).shoulderTilt.value, 45);
});

test("visibility, presence and boundaries are checked per point and model", () => {
  const p = { x: 0, y: 1, z: 0 };
  assert.ok(isVisible({ ...p, visibility: 0 }, "face"));
  assert.ok(!isVisible(p, "pose"));
  assert.ok(isVisible({ ...p, visibility: 0.5, presence: 0.5 }, "pose"));
  assert.ok(!isVisible({ ...p, visibility: 1, presence: 0.49 }, "pose"));
  assert.ok(!isVisible({ ...p, visibility: 0.49 }, "pose"));
  assert.ok(!isVisible({ ...p, x: NaN }, "face"));
  const d = fixture();
  d.pose.landmarks[0][28].y = 1.2;
  d.face.faceBlendshapes[0].categories.shift();
  const m = metrics(d);
  assert.match(validate(d).join(" "), /cropped/);
  assert.equal(m.stanceWidth.value, null);
  assert.match(m.stanceWidth.reason ?? "", /28/);
  assert.deepEqual(m.stanceWidth.lines, []);
  assert.equal(m.elbowLeft.value, 90);
  assert.equal(m.smile.value, null);
  assert.equal(m.smileAsymmetry.value, null);
  assert.equal(m.mouthOpen.value, 0.25);
  d.pose.landmarks[0].length = 14;
  assert.equal(metrics(d).elbowLeft.value, null);
});

test("an absent model leaves independent measurements available", () => {
  const d = fixture();
  d.face.faceLandmarks = [];
  assert.match(validate(d).join(" "), /No face/);
  assert.equal(metrics(d).faceWidth.value, null);
  assert.equal(metrics(d).smile.value, null);
  assert.equal(metrics(d).elbowLeft.value, 90);
  d.pose.landmarks.length = 0;
  assert.match(validate(d).join(" "), /No pose/);
  assert.ok(measure(d).every(row => row.value === null && row.reason));
});

test("collapsed facial spans invalidate ratios while true zero coefficients remain valid", () => {
  const d = fixture();
  d.face.faceLandmarks[0][454] = d.face.faceLandmarks[0][234];
  const m = metrics(d);
  assert.equal(m.faceWidth.value, null);
  assert.equal(m.eyeSeparation.value, null);
  assert.equal(m.cheekAsymmetry.value, null);
  assert.equal(m.browLift.value, 0);
});

test("group images, invalid sizes and extreme exposure never contribute values", () => {
  for (const mutate of [
    (d: Detection) => d.pose.landmarks.push(d.pose.landmarks[0]),
    (d: Detection) => d.face.faceLandmarks.push(d.face.faceLandmarks[0]),
    (d: Detection) => d.brightness = 10,
    (d: Detection) => d.brightness = 255,
    (d: Detection) => d.width = 0,
  ]) {
    const d = fixture();
    mutate(d);
    assert.ok(validate(d).length);
    assert.ok(measure(d).every(row => row.value === null && row.reason && !row.points.length));
  }
});

test("matrix angles use column-major order and handle invalid or singular inputs", () => {
  const d = fixture();
  const matrix = d.face.facialTransformationMatrixes[0];
  matrix.data = [0, 2, 0, 0, -2, 0, 0, 0, 0, 0, 2, 0, 5, 0, 0, 1];
  assert.equal(headAngles(d)?.roll, 90);
  matrix.data = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
  assert.equal(headAngles(d)?.pitch, 90);
  matrix.data = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];
  assert.deepEqual(headAngles(d), { pitch: null, yaw: 90, roll: null });
  assert.match(validate(d).join(" "), /Extreme head rotation/);
  assert.equal(metrics(d).smile.value, null);
  assert.equal(metrics(d).faceWidth.value, null);
  assert.equal(metrics(d).elbowLeft.value, 90);
  matrix.data.fill(0);
  assert.equal(headAngles(d), null);
  d.face.facialTransformationMatrixes = [];
  assert.equal(metrics(d).yaw.value, null);
  assert.equal(metrics(d).faceWidth.value, 0.5);
});

test("five photos retain real zeros, skip missing readings and handle angle seams", () => {
  const photos = [0, 0.25, 0.95, null, null].map((score, index) => {
    const d = fixture();
    if (score === null) d.face.faceLandmarks = [];
    else d.face.faceBlendshapes[0].categories[0].score = score;
    const m = metrics(d);
    m.eyeTilt.value = [89, -89][index] ?? null;
    return Object.values(m);
  });
  const result = aggregate(photos);
  assert.deepEqual(result.smile, { median: 0.5, count: 3 });
  assert.deepEqual(result.browLift, { median: 0, count: 3 });
  assert.deepEqual(result.eyeTilt, { median: -90, count: 2 });
  assert.deepEqual(result.elbowLeft, { median: 90, count: 5 });
  assert.deepEqual(result.elbowRight, { median: null, count: 0 });
  assert.deepEqual(aggregate([]), {});
  const tilt = metrics(fixture()).eyeTilt;
  assert.deepEqual(aggregate([[tilt], [{ ...tilt, value: -90 }]]).eyeTilt, { median: null, count: 2 });
});
