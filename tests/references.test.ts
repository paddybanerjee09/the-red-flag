import assert from "node:assert/strict";
import test from "node:test";
import {
  cueSchema, groupReferences, parseCueRefs, parseReferences, parseSceneReferences, referenceSchema, sceneReferenceSchema,
  type PhotoReference, type SceneReference,
} from "../lib/photo/references.ts";
import { recurringArrangements } from "../lib/photo/calibration.ts";
import type { ReportInput } from "../lib/photo/context.ts";

const photos = ["Book", "Pet", "Flowers", "Two or more phones", "Mirror selfie"].map((detail, i) => ({
  frame: { photoId: String(i), faces: 1,
    framing: "portrait", brightness: "high" },
  receipt: { observations: [detail] },
})) satisfies ReportInput["photos"];

test("repeated staging follows only the supporting photos in the current selection", () => {
  const detail = "Towel hanging over the edge of the bench";
  const batch = photos.map(({ frame }, i) => ({
    frame, receipt: { observations: ["Gym equipment", "Towel", "Bench", ...(i % 2 === 0 ? [detail] : [])] },
  }));
  const refs = [1, 3, 5].map(photo => ({ field: "caughtLine", detail, photo }));
  assert.deepEqual(recurringArrangements(batch), [{ detail, photos: [1, 3, 5] }]);
  assert.deepEqual(parseReferences(refs, batch), refs);
  assert.deepEqual(groupReferences(parseReferences(refs, batch)).caught?.line,
    [1, 3, 5].map(photo => ({ photo, details: [detail] })));
  assert.throws(() => parseSceneReferences([{ field: "venue", photo: 2, detail }], batch));
  assert.throws(() => parseCueRefs([{ photo: 4, detail }], batch));
  const edited = [batch[1], batch[4], batch[0]];
  assert.deepEqual(recurringArrangements(edited), [{ detail, photos: [2, 3] }]);
  assert.throws(() => parseReferences(refs, edited));
  assert.deepEqual(recurringArrangements(edited.slice(0, 2)), []);
  assert.deepEqual(recurringArrangements([batch[0], batch[0]]), []);
  const forged = { ...batch[0], receipt: { observations: [detail] } };
  assert.throws(() => parseReferences([refs[0]], [forged]));
  assert.deepEqual(recurringArrangements([forged, batch[2]]), []);
});

test("citation schemas allow bounded details but all sources require exact, retained labels on the cited photo", () => {
  const item = "Blue patterned cotton tablecloth";
  const anchor = "Tall freestanding kitchen island";
  const detail = "Blue patterned cotton tablecloth hanging over the edge of the tall freestanding kitchen island";
  const batch = [
    { frame: photos[0].frame, receipt: { observations: [item, anchor, detail] } },
    { frame: photos[1].frame, receipt: { observations: [item, anchor] } },
  ];
  for (const schema of [cueSchema, referenceSchema, sceneReferenceSchema]) {
    const field = schema.items.properties.detail;
    assert.equal(field.type, "string");
    assert.equal(field.minLength, 1);
    assert.equal(field.maxLength, detail.length);
    assert.ok(!("enum" in field));
  }
  for (const name of [item, anchor, detail]) {
    const cue = { photo: 1, detail: name };
    const score = { ...cue, field: "scoreLine" };
    const scene = { ...cue, field: "venue" };
    assert.deepEqual(parseCueRefs([cue], batch), [cue]);
    assert.deepEqual(parseReferences([score], batch), [score]);
    assert.deepEqual(parseSceneReferences([scene], batch), [scene]);
  }
  for (const cue of [{ photo: 2, detail }, { photo: 1, detail: item.toLowerCase() },
    { photo: 1, detail: "Tall freestanding kitchen island on blue patterned cotton tablecloth" }, { photo: 1, detail: "Birthday cake" }]) {
    assert.throws(() => parseCueRefs([cue], batch));
    assert.throws(() => parseReferences([{ ...cue, field: "caughtLine" }], batch));
    assert.throws(() => parseSceneReferences([{ ...cue, field: "alibi" }], batch));
  }
});

test("identical title and description photo sets merge regardless of order, preserving unique details", () => {
  const refs: PhotoReference[] = [
    { field: "typeTitle", photo: 2, detail: "Pet" },
    { field: "typeTitle", photo: 1, detail: "Book" },
    { field: "typeLine", photo: 1, detail: "High brightness" },
    { field: "typeLine", photo: 2, detail: "Pet" },
    { field: "typeLine", photo: 2, detail: "Portrait framing" },
  ];
  assert.deepEqual(groupReferences(refs), {
    type: { title: [{ photo: 1, details: ["Book", "High brightness"] },
      { photo: 2, details: ["Pet", "Portrait framing"] }], line: [] },
  });
});

test("partial overlap keeps both sets intact and limits each dialog to its own details", () => {
  const refs: PhotoReference[] = [
    { field: "partnerTitle", photo: 1, detail: "Book" },
    { field: "partnerLine", photo: 2, detail: "Pet" },
    { field: "partnerLine", photo: 1, detail: "Portrait framing" },
    { field: "scoreLine", photo: 5, detail: "Mirror selfie" },
    { field: "excuse", photo: 4, detail: "Two or more phones" },
  ];
  assert.deepEqual(groupReferences(refs), {
    partner: { title: [{ photo: 1, details: ["Book"] }],
      line: [{ photo: 1, details: ["Portrait framing"] }, { photo: 2, details: ["Pet"] }] },
    score: { title: [], line: [{ photo: 5, details: ["Mirror selfie"] }] },
    excuse: { title: [{ photo: 4, details: ["Two or more phones"] }], line: [] },
  });
  assert.deepEqual(groupReferences([]), {});
});

test("five distinct sources fit one line and a reference must still match after a photo change", () => {
  const refs: PhotoReference[] = photos.map(({ receipt }, i) =>
    ({ field: "credibilityLine", photo: i + 1, detail: receipt.observations[0] }));
  const groups = groupReferences(parseReferences([...refs].reverse(), photos));
  assert.deepEqual(groups.credibility?.line.map(source => source.photo), [1, 2, 3, 4, 5]);
  assert.throws(() => parseReferences(refs, photos.slice(0, 4)));
  assert.throws(() => parseReferences(refs, [...photos].reverse()));
  assert.throws(() => parseReferences([{ ...refs[0], detail: "Low brightness" }], photos));
  const untrusted = { frame: photos[0].frame, receipt: { observations: ["<img>"] } };
  assert.throws(() => parseReferences([{ ...refs[0], detail: "<img>" }], [untrusted]));
});

test("shared references cover only the three scores and each scene needs a checked source", () => {
  const scores = ["scoreLine", "caughtLine", "credibilityLine"];
  const scene = ["excuse", "reactionLine", "venue", "alibi", "sceneLine"];
  assert.deepEqual(referenceSchema.items.properties.field.enum, scores);
  assert.deepEqual(sceneReferenceSchema.items.properties.field.enum, scene);
  assert.equal(sceneReferenceSchema.minItems, 1);
  assert.equal(sceneReferenceSchema.maxItems, 25);
  assert.deepEqual(parseReferences([], photos), []);
  const ref = (field: string) => ({ field, photo: 1, detail: "Book" });
  assert.deepEqual(parseReferences(scores.map(ref), photos), scores.map(ref));
  assert.deepEqual(parseSceneReferences(scene.map(ref), photos), scene.map(ref));
  for (const field of scene) assert.throws(() => parseReferences([ref(field)], photos));
  for (const field of scores) assert.throws(() => parseSceneReferences([ref(field)], photos));
  for (const field of ["time", "readTime", "spotTitle", "spotLine", "typeLine", "partnerTitle"]) {
    assert.throws(() => parseReferences([ref(field)], photos));
    assert.throws(() => parseSceneReferences([ref(field)], photos));
  }
});

test("each scene field allows five distinct checked details and rejects invalid entries", () => {
  const fields = sceneReferenceSchema.items.properties.field.enum;
  const all = fields.flatMap(field => photos.map(({ receipt }, index) =>
    ({ field, photo: index + 1, detail: receipt.observations[0] })));
  assert.deepEqual(parseSceneReferences(all, photos), all);
  const one: SceneReference = { field: "alibi", photo: 1, detail: "Book" };
  assert.deepEqual(parseSceneReferences([one], photos), [one]);
  const five = all.filter(item => item.field === one.field);
  for (const invalid of [
    undefined, null, [], [null], [one, one], [{ ...one, time: "10" }], [{ ...one, photo: 2 }],
    [{ ...one, photo: 0 }], [{ ...one, photo: 6 }], [{ ...one, detail: "Invented label" }],
    [...five, { ...one, detail: "High brightness" }],
  ]) assert.throws(() => parseSceneReferences(invalid, photos));
});

test("matching scene sources merge by venue, then alibi, then line, independently of the reply", () => {
  const refs = parseSceneReferences([
    { field: "sceneLine", photo: 1, detail: "High brightness" },
    { field: "alibi", photo: 1, detail: "Portrait framing" },
    { field: "reactionLine", photo: 1, detail: "Portrait framing" },
    { field: "venue", photo: 2, detail: "Pet" },
    { field: "venue", photo: 1, detail: "Book" },
    { field: "alibi", photo: 2, detail: "Pet" },
    { field: "sceneLine", photo: 2, detail: "High brightness" },
    { field: "excuse", photo: 1, detail: "Book" },
  ], photos);
  assert.deepEqual(groupReferences(refs), {
    spot: { title: [
      { photo: 1, details: ["Book", "Portrait framing", "High brightness"] },
      { photo: 2, details: ["Pet", "High brightness"] },
    ], alibi: [], line: [] },
    excuse: { title: [{ photo: 1, details: ["Book", "Portrait framing"] }], line: [] },
  });
});

test("partial overlaps keep their own details and absent alibi sources create no row", () => {
  const refs = parseSceneReferences([
    { field: "venue", photo: 1, detail: "Book" },
    { field: "venue", photo: 2, detail: "Pet" },
    { field: "sceneLine", photo: 1, detail: "Portrait framing" },
    { field: "reactionLine", photo: 1, detail: "Book" },
  ], photos);
  const title = [{ photo: 1, details: ["Book"] }, { photo: 2, details: ["Pet"] }];
  const line = [{ photo: 1, details: ["Portrait framing"] }];
  assert.deepEqual(groupReferences(refs), {
    spot: { title, line },
    excuse: { title: [], line: [{ photo: 1, details: ["Book"] }] },
  });
  assert.deepEqual(groupReferences([...refs, { field: "alibi", photo: 1, detail: "High brightness" }]).spot,
    { title, alibi: [{ photo: 1, details: ["High brightness", "Portrait framing"] }], line: [] });
  assert.deepEqual(groupReferences([...refs, { field: "alibi", photo: 2, detail: "High brightness" }]).spot,
    { title, alibi: [{ photo: 2, details: ["High brightness"] }], line });
});
