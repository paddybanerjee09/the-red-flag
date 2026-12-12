import assert from "node:assert/strict";
import { test } from "node:test";
import {
  angle, correctRotation, distance2D, distance3D, horizontalInclination, mean, median,
  midpoint, normalize, ratio, standardDeviation, toPixels, vector, verticalInclination,
  weightedAverage,
} from "../lib/vision/geometry.ts";

const origin = { x: 0, y: 0 };
const end = { x: 3, y: 4 };
const invalid = { x: NaN, y: 1 };

test("distances, midpoints and vectors use the input units", () => {
  assert.equal(distance2D(origin, end), 5);
  assert.equal(distance3D({ ...origin, z: 1 }, { ...end, z: 13 }), 13);
  assert.deepEqual(midpoint(origin, end), { x: 1.5, y: 2 });
  assert.deepEqual(vector(end, origin), { x: -3, y: -4 });
  assert.equal(ratio(3, 2), 1.5);
  assert.equal(ratio(0, 1), 0);
});

test("pixel correction, normalization and undoing clockwise image rotation", () => {
  const tip = { x: 0.25, y: 0.5 };
  const pixels = toPixels(tip, 800, 400);
  assert.ok(pixels);
  assert.deepEqual(normalize(pixels, 800, 400), tip);
  assert.equal(horizontalInclination(origin, pixels), 45);
  assert.equal(horizontalInclination(pixels, origin), 45);
  assert.equal(verticalInclination(pixels, origin), -45);
  const rotated = correctRotation({ x: 4, y: 6 }, { x: 4, y: 4 }, 90);
  assert.ok(rotated);
  assert.ok(Math.abs(rotated.x - 6) < 1e-9 && Math.abs(rotated.y - 4) < 1e-9);
});

test("interior angles include 0, right and straight, with a wrap across ±180°", () => {
  assert.equal(angle(end, origin, end), 0);
  assert.equal(angle({ x: -1, y: 1 }, origin, { x: -1, y: -1 }), 90);
  assert.equal(angle({ x: -1, y: 0 }, origin, { x: 1, y: 0 }), 180);
});

test("statistics handle even and odd lengths, zero weights and a singleton", () => {
  const sample = [3, 0, 7, 2];
  assert.equal(mean(sample), 3);
  assert.equal(median(sample), 2.5);
  assert.deepEqual(sample, [3, 0, 7, 2]);
  assert.equal(median([3, 10000, 1]), 3);
  assert.equal(standardDeviation([3]), 0);
  assert.equal(standardDeviation([1, 3]), 1);
  assert.equal(weightedAverage([1, 3, 5], [1, 0, 3]), 4);
});

test("undefined geometry and invalid statistics never produce NaN or Infinity", () => {
  for (const result of [
    distance2D(origin, invalid), distance3D({ ...origin, z: 1 }, { ...end, z: Infinity }),
    vector(invalid, end), midpoint(origin, invalid), angle(end, end, origin),
    horizontalInclination(end, end), verticalInclination(origin, invalid),
    normalize(end, 1, 0), toPixels(origin, Infinity, 1), correctRotation(end, origin, NaN),
    ratio(null, 1), ratio(4, 0), ratio(1, Infinity), ratio(Infinity, 2),
    mean([]), mean([NaN]), median([Infinity]), median([]), standardDeviation([]),
    weightedAverage([3], [0]), weightedAverage([2], [-1]), weightedAverage([4, 5], [1]),
  ]) assert.equal(result, null);
});
