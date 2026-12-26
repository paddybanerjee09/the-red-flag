import assert from "node:assert/strict";
import test from "node:test";
import { isFrameSummary, isRegion, type PhotoSelection } from "../lib/photo/context.ts";
import type { FaceOption, PhotoCheck } from "../lib/vision/client.ts";
import { checkedPhoto, reviewFiles, selectionFor, targetChanged } from "../lib/vision/review.ts";

const file = () => new File(["sample"], "same.png", { type: "image/png" });
const first: FaceOption = {
  region: { x: 0, y: 0, width: 0.4, height: 0.6 },
};
const second: FaceOption = {
  region: { ...first.region, x: 0.5 },
};
const ready = (...faces: FaceOption[]): PhotoCheck => ({
  status: "ready", framing: "portrait", brightness: "medium", faces, people: [],
});

test("identity follows the retained file through removal and reorder, never matching by name or bytes", () => {
  const original = reviewFiles([file(), file(), file()]).map(photo => checkedPhoto(photo, ready(first)));
  const [a, b, c] = original;
  const replacement = file();
  const next = reviewFiles([c.file, replacement, a.file], original);
  assert.equal(next[0], c);
  assert.equal(next[2], a);
  assert.notEqual(next[1].id, b.id);
  assert.equal(selectionFor(next[1]), null);
  assert.equal(new Set(next.map(photo => photo.id)).size, 3);
  assert.notEqual(reviewFiles([a.file])[0].id, a.id);
});

test("one face is suggested, groups require a choice, and only the selected box leaves review", () => {
  const [photo] = reviewFiles([file()]);
  const single = checkedPhoto(photo, ready(first));
  assert.equal(single.selected, 0);
  assert.deepEqual(selectionFor(single)?.region, first.region);
  const group = checkedPhoto(photo, ready(first, second));
  assert.equal(selectionFor(group), null);
  const picked = { ...group, selected: 1 };
  assert.deepEqual(selectionFor(picked), {
    frame: { photoId: photo.id, faces: 2, framing: "portrait", brightness: "medium" },
    region: second.region,
  });
  assert.equal(selectionFor({ ...picked, problem: "selection" }), null);
  assert.equal(selectionFor({ ...picked, selected: 2 }), null);
});

test("a manual point works with zero, one or several suggestions and survives an unchanged retry", () => {
  const [photo] = reviewFiles([file()]);
  for (const check of [ready(), ready(first), ready(first, second)]) {
    const original = checkedPhoto(photo, check);
    if (!original.check || original.check.status !== "ready") assert.fail();
    const frame = { photoId: photo.id, faces: original.check.faces.length, framing: "portrait", brightness: "medium" };
    assert.ok(isFrameSummary(frame));
    if (!frame.faces) assert.equal(selectionFor(original), null);
    for (const manual of [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0.7, y: 0.35 }]) {
      const picked = { ...original, selected: null, manual };
      const selection: PhotoSelection = { frame, region: null, point: manual };
      assert.deepEqual(selectionFor(picked), selection);
      const retried = checkedPhoto(picked, check);
      assert.deepEqual(selectionFor(retried), selection);
      assert.equal(targetChanged(picked, retried), false);
      assert.equal(targetChanged(picked, original), true);
      assert.equal(targetChanged(picked, { ...picked, manual: { x: 0.5, y: 0.5 } }), true);
    }
  }
});

test("a point outside detections survives a retry, while a changed manifest requires new permission", () => {
  const [photo] = reviewFiles([file()]);
  const person = { x: 0.2, y: 0.1, width: 0.4, height: 0.8 };
  const detected = { status: "ready", framing: "portrait", brightness: "high" } as const;
  const body = checkedPhoto(photo, { ...detected, faces: [], people: [person] });
  const manual = { x: 0.4, y: 0.8 };
  const marked = { ...body, manual };
  assert.equal(selectionFor(body), null);
  const outside = { x: 0.1, y: 0.8 };
  assert.deepEqual(selectionFor({ ...body, manual: outside })?.point, outside);
  const selection = selectionFor(marked);
  assert.deepEqual(selection?.point, manual);
  assert.equal(selection?.frame.faces, 0);
  assert.equal(JSON.stringify(selection).includes("people"), false);
  const changed = checkedPhoto(marked, { ...detected, faces: [first], people: [] });
  assert.equal(targetChanged(marked, changed), true);
  assert.deepEqual(selectionFor(changed)?.point, manual);
  const missed = checkedPhoto(marked, { ...detected, faces: [], people: [] });
  assert.deepEqual(selectionFor(missed), selection);
  assert.equal(targetChanged(marked, missed), false);
  const darker = checkedPhoto(marked, { ...detected, brightness: "low", faces: [], people: [] });
  assert.equal(targetChanged(marked, darker), true);
  const replaced = reviewFiles([file()], [marked])[0];
  assert.equal(replaced.manual, undefined);
  assert.equal(selectionFor(replaced), null);
  for (const reason of ["technical", "empty", "permission"] as const) {
    assert.equal(selectionFor({ ...checkedPhoto(photo, { status: "error", reason }), manual }), null);
  }
});

test("one face plus another person requires a choice and a point without revealing body boxes", () => {
  const [photo] = reviewFiles([file()]);
  const one = ready(first);
  if (one.status !== "ready") assert.fail();
  const same = checkedPhoto(photo, { ...one, people: [first.region] });
  assert.equal(same.selected, 0);
  assert.equal(selectionFor(same)?.point, undefined);
  for (const people of [[second.region], [first.region, second.region]]) {
    const mixed = checkedPhoto(photo, { ...one, people });
    assert.equal(mixed.selected, null);
    assert.equal(selectionFor(mixed), null);
    const selection = selectionFor({ ...mixed, selected: 0 });
    assert.deepEqual(selection, {
      frame: { photoId: photo.id, faces: 1, framing: "portrait", brightness: "medium" },
      region: null, point: { x: 0.2, y: 0.3 },
    });
    assert.equal(checkedPhoto(same, { ...one, people }).selected, null);
    const manual = { x: 0.7, y: 0.4 };
    assert.deepEqual(selectionFor({ ...mixed, manual })?.point, manual);
  }
});

test("invalid, mixed, failed and unresolved manual selections are never submitted", () => {
  const [photo] = reviewFiles([file()]);
  const manual = { x: 0.5, y: 0.4 };
  assert.equal(selectionFor({ ...photo, manual }), null);
  assert.equal(selectionFor({ ...checkedPhoto(photo, ready(first)), manual }), null);
  const failure = checkedPhoto(photo, { status: "error", reason: "permission" });
  assert.equal(selectionFor({ ...failure, manual }), null);
  const picked = { ...checkedPhoto(photo, ready()), manual };
  assert.equal(selectionFor({ ...picked, problem: "selection" }), null);
  for (const patch of [{ x: -0.01 }, { y: 1.1 }, { x: NaN }, { y: Infinity }, { width: 0.1 }]) {
    assert.equal(selectionFor({ ...picked, manual: { ...manual, ...patch } }), null);
  }
});

test("a technical retry keeps an unchanged choice but never silently switches the person", () => {
  const [photo] = reviewFiles([file()]);
  const previous = { ...checkedPhoto(photo, ready(first, second)), selected: 1, problem: "unavailable" as const };
  const retried = checkedPhoto(previous, ready(first, second));
  assert.equal(retried.id, previous.id);
  assert.equal(retried.selected, 1);
  assert.equal(retried.problem, undefined);
  assert.equal(checkedPhoto(previous, ready(second, first)).selected, null);
  assert.equal(checkedPhoto(previous, ready(second)).selected, null);
});

test("only supported frame metadata and bounded geometry are valid", () => {
  const [item] = reviewFiles([file()]);
  const { frame, region } = selectionFor(checkedPhoto(item, ready(first)))!;
  assert.ok(isFrameSummary(frame) && isRegion(region));
  for (const patch of [{ photoId: "filename" }, { faces: -1 }, { faces: 7 }, { faces: 1.2 }, { landmarks: [] },
    { region }, { expression: "angry" }, { point: { x: 0, y: 0 } }]) {
    assert.equal(isFrameSummary({ ...frame, ...patch }), false);
  }
  for (const patch of [{ x: -1 }, { y: NaN }, { width: 0 }, { height: Infinity }, { x: 0.9 }, { nose: {} }]) {
    assert.equal(isRegion({ ...region, ...patch }), false);
  }
});

test("a new automatic target on retry requires fresh permission, including a changed region", () => {
  const [photo] = reviewFiles([file()]);
  const previous = checkedPhoto(photo, ready(first));
  assert.equal(targetChanged(photo, previous), false);
  assert.equal(targetChanged(previous, checkedPhoto(previous, ready(first))), false);
  assert.equal(targetChanged(previous, checkedPhoto(previous, ready(second))), true);
  assert.equal(targetChanged(previous, checkedPhoto(previous, ready(first, second))), true);
});
