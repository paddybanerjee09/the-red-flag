import assert from "node:assert/strict";
import test from "node:test";
import { observations, parseAnalysis, photoCards } from "../lib/photo/calibration.ts";
import { isPhotoEdition, isPhotoResult, type PhotoEdition } from "../lib/photo/edition.ts";
import { buildWrapped, points, posters } from "../lib/story.ts";

function fixture(...ids: string[]): PhotoEdition {
  const analysis = parseAnalysis({
    schema_version: "2.0",
    image_quality: "adequate",
    features: ids.map(id => ({
      id, state: "present", visibility_confidence: .95, evidence: "Unpublished model evidence",
    })),
  });
  return { source: "vision", observations: observations(analysis), cards: photoCards(analysis) };
}

test("each photo retains its cards, scores and position on replay and export", () => {
  const photos = [
    fixture("book_visible", "sunglasses"), fixture("red_clothing"), fixture("peace_sign"),
    fixture("pet_visible"), fixture("mirror_selfie"),
  ];
  const expected = photos.flatMap((photo, i) => photo.cards.map(card => ({
    photoNumber: i + 1, title: card.title, detail: card.detail, score: card.score,
  })));
  assert.ok(isPhotoResult(photos));
  const slides = buildWrapped(photos);
  const frames = slides.filter(slide => slide.kind === "photo");
  assert.deepEqual(frames.map(({ photoNumber, title, detail, score }) => ({
    photoNumber, title, detail, score,
  })), expected);
  assert.ok(slides.every(slide => slide.edition === "Photo edition"));
  assert.deepEqual(buildWrapped(photos), slides);

  const exports = posters(slides);
  assert.deepEqual(exports.map(poster => poster.title), expected.map(card => card.title));
  for (const [i, frame] of frames.entries()) {
    assert.equal(exports[i].edition, "Photo edition");
    assert.equal(points(frame), frame.score === undefined ? "" : frame.score + " / 100 photo style points");
    if (frame.score !== undefined) assert.equal(exports[i].caption, points(frame));
  }
  assert.deepEqual(posters(buildWrapped(photos)), exports);
  assert.doesNotMatch(JSON.stringify([slides, exports]),
    /Cheater (Index|Score)|Dating assessment|index points|first date|scenario|will cheat|probability|likelihood/i);
});

test("an analyzed image with no qualifying details still has one unscored card", () => {
  const photo = fixture();
  assert.ok(isPhotoEdition(photo));
  const slides = buildWrapped([photo]);
  const frames = slides.filter(slide => slide.kind === "photo");
  assert.equal(frames.length, 1);
  assert.equal(frames[0].title, photo.cards[0].title);
  assert.equal(frames[0].score, undefined);
  assert.equal(points(frames[0]), "");
  const exports = posters(slides);
  assert.equal(exports.length, 1);
  assert.doesNotMatch(exports[0].caption, /points|\/ 100|%/i);
});

test("Wrapped excludes raw evidence, names and source images from slides and posters", () => {
  const photo = fixture("red_clothing");
  const privateFields = { name: "Morgan", image: "data:image/png;base64,AAAA", evidence: "Raw observation" };
  const input = { ...photo, ...privateFields, cards: photo.cards.map(card => ({ ...card, ...privateFields })) };
  const slides = buildWrapped([input]);
  const exports = posters(slides);
  assert.deepEqual(Object.keys(exports[0]).sort(), ["caption", "edition", "metric", "note", "title"]);
  assert.doesNotMatch(JSON.stringify([slides, exports]), /Unpublished model evidence|Morgan|data:image|Raw observation/);
});

test("Wrapped rejects missing photos, more than five photos and any malformed result", () => {
  const valid = fixture("sunglasses");
  const card = valid.cards[0];
  const invalid = [
    null, { ...valid, source: "unknown" }, { ...valid, observations: [42] }, { ...valid, cards: [] },
    ...[{ title: " " }, { detail: "" }, { score: NaN }, { score: -1 }, { score: 101 }].map(change => ({
      ...valid, cards: [{ ...card, ...change }],
    })),
  ];
  for (const photo of invalid) assert.equal(isPhotoEdition(photo), false);
  for (const photos of [[], Array(6).fill(valid), ...invalid.map(photo => [valid, photo])]) {
    assert.equal(isPhotoResult(photos), false);
    assert.throws(() => buildWrapped(photos as PhotoEdition[]));
  }
});
