import assert from "node:assert/strict";
import test from "node:test";
import { contains, personRegion } from "../lib/vision/people.ts";

const category = { categoryName: "person", displayName: "", score: 0.91, index: 0 };
const box = { originX: 80, originY: 50, width: 160, height: 100, angle: 0 };

test("only the clipped upright person box remains after local detection", () => {
  const detected = { categories: [category], boundingBox: box };
  assert.deepEqual(personRegion(detected, 320, 200), { x: 0.25, y: 0.25, width: 0.5, height: 0.5 });
  const clipped = { ...box, originX: -80, originY: 150 };
  const region = personRegion({ ...detected, boundingBox: clipped }, 320, 200);
  assert.deepEqual(region, { x: 0, y: 0.75, width: 0.25, height: 0.25 });
  assert.ok(contains(region, { x: 0.25, y: 1 }));
  assert.ok(!contains(region, { x: 0.251, y: 1 }));
});

test("the person score cutoff is inclusive and never sent with the box", () => {
  const scoreBox = (score: number) => personRegion({ categories: [{ ...category, score }], boundingBox: box }, 320, 200);
  assert.equal(scoreBox(0.4999), null);
  assert.deepEqual(scoreBox(0.50), { x: 0.25, y: 0.25, width: 0.5, height: 0.5 });
});

test("non-person classes and untrusted boxes cannot support a selection", () => {
  const valid = { categories: [category], boundingBox: box };
  for (const patch of [{ categoryName: "dog" }, { score: 0 }, { score: NaN }, { score: 2 }]) {
    assert.equal(personRegion({ ...valid, categories: [{ ...category, ...patch }] }, 320, 200), null);
  }
  for (const patch of [{ originX: 320 }, { originY: -100 }, { width: 0 }, { height: -1 }, { width: NaN }]) {
    assert.equal(personRegion({ ...valid, boundingBox: { ...box, ...patch } }, 320, 200), null);
  }
  assert.equal(personRegion({ categories: [category] }, 320, 200), null);
  assert.equal(personRegion(valid, 0, 200), null);
});
