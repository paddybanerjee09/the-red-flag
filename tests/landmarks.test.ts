import assert from "node:assert/strict";
import test from "node:test";
import { faceDetails, uniformColor } from "../lib/vision/landmarks.ts";

test("uniform frames are blank, but even faint or isolated colour changes are retained", () => {
  for (const rgb of [[0, 0, 0], [255, 255, 255], [18, 23, 49]]) {
    const data = new Uint8ClampedArray([...rgb, 255, ...rgb, 255, ...rgb, 255]);
    assert.ok(uniformColor(data));
    for (const channel of [0, 1, 2]) {
      const varied = data.slice();
      varied[8 + channel] ^= 1;
      assert.ok(!uniformColor(varied));
    }
  }
});

function mesh() {
  const points = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }));
  points[234].x = 0.25;
  points[454].x = 0.75;
  points[10].y = 0.125;
  points[152].y = 0.875;
  return points;
}

test("only the clipped oval determines the region, allowing a cropped forehead and chin", () => {
  const points = mesh();
  points[468].x = 0;
  assert.deepEqual(faceDetails(points), {
    region: { x: 0.25, y: 0.125, width: 0.5, height: 0.75 },
  });
  points[10].y = -0.1;
  points[152].y = 1.1;
  points[454].x = 1.1;
  assert.deepEqual(faceDetails(points), {
    region: { x: 0.25, y: 0, width: 0.75, height: 1 },
  });
});

test("missing in-frame eyes, nose or lips do not veto a suggested region", () => {
  const points = mesh();
  const expected = faceDetails(points);
  for (const index of [263, 362, 33, 133, 1, 0, 17, 13, 14]) points[index].x = -0.1;
  assert.deepEqual(faceDetails(points), expected);
});

test("incomplete, nonfinite, flat or wholly off-frame face geometry fails closed", () => {
  const points = mesh();
  assert.equal(faceDetails(points.slice(0, 467)), null);
  assert.equal(faceDetails(Array(478)), null);
  assert.equal(faceDetails(points.map(p => ({ ...p, x: 0.5 }))), null);
  assert.equal(faceDetails(points.map(p => ({ ...p, y: p.y + 1 }))), null);
  points[10].x = NaN;
  assert.equal(faceDetails(points), null);
  points[10].x = Infinity;
  assert.equal(faceDetails(points), null);
});
