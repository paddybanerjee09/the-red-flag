import assert from "node:assert/strict";
import test from "node:test";
import { editorSchema, reviewedReply } from "../lib/photo/editor.ts";
import { matches, replySchema, storyFromReply, validateReply } from "../lib/photo/reply.ts";
import { editorRequest, validatePrivateBody } from "../lib/photo/report.ts";
import { decodeWriter, writerDraft } from "../lib/photo/wire.ts";
import { frame, landscape, quiz } from "./luna-fixtures.ts";
import { fixture } from "./story-fixture.mjs";

const frames = [frame, landscape];

function high(attraction = "Both") {
  const profile = { ...quiz, attraction };
  const playback = validateReply(fixture(50, frames.length, attraction, profile.relationship), profile, frames);
  const wire = writerDraft(playback);
  const report = wire.report;
  assert.ok("setup" in report);
  return { profile, playback, wire: { ...wire, report } };
}

for (const [attraction, keys] of [
  ["Male", ["male"]], ["Female", ["female"]],
  ["Both", ["best", "female", "male"]], ["Other", ["best", "female", "male"]],
] as const) {
  test("writer and editor share one setup and the exact pools for " + attraction, () => {
    const { profile, wire, playback } = high(attraction);
    const { setup, partners } = wire.report;
    assert.deepEqual(Object.keys(setup).sort(), ["alibi", "excuse", "reaction", "readTime"]);
    assert.deepEqual(Object.keys(partners).sort(), keys);
    for (const candidate of [partners.male, partners.female]) {
      if (candidate) assert.deepEqual(Object.keys(candidate).sort(), ["clue", "partner", "secondClue"]);
    }
    const schema = replySchema(profile, frames.length);
    assert.ok(matches(wire, schema));
    const wrong = keys.length === 1 ? { ...partners, best: keys[0] } : { male: partners.male };
    assert.equal(matches({ ...wire, report: { ...wire.report, partners: wrong } }, schema), false);
    assert.equal(matches(playback, schema), false);
    assert.throws(() => decodeWriter(playback, profile, frames));
    assert.throws(() => validateReply(wire, profile, frames));
    const decoded = decodeWriter(JSON.parse(JSON.stringify(wire)), profile, frames);
    assert.deepEqual(decoded, playback);
    assert.deepEqual(writerDraft(decoded), wire);

    const request = editorRequest(profile, decoded);
    const [part] = request.input[0].content;
    assert.equal(part.type, "input_text");
    assert.deepEqual(JSON.parse(part.text).draft, wire);
    assert.ok(validatePrivateBody(request));
    const revised = reviewedReply(decoded, { edits: [{ field: "alibi", text: "The library closes at midnight." }] },
      profile, frames);
    const story = storyFromReply(revised, profile, frames);
    assert.ok(story.branch === "high");
    assert.equal(story.alibi.text, "The library closes at midnight.");
  });
}

test("one shared edit updates both candidates without aliasing setup lines, photos or the prior draft", () => {
  const { wire } = high();
  wire.report.partners.best = "female";
  wire.report.setup.excuse.photos = [2, 1];
  const draft = decodeWriter(wire, quiz, frames);
  const before = structuredClone(draft);
  const text = "I will put the book through the night slot.";
  const edited = reviewedReply(draft, { edits: [{ field: "excuse", text }] }, quiz, frames);
  assert.deepEqual(draft, before);
  const expected = structuredClone(wire);
  expected.report.setup.excuse.text = text;
  assert.deepEqual(writerDraft(edited), expected);
  for (const item of [draft, edited]) {
    assert.ok(item.report.branch === "high");
    const { male, female } = item.report.partners;
    assert.ok(male && female);
    for (const key of ["excuse", "reaction", "alibi"] as const) {
      assert.notEqual(male[key], female[key]);
      assert.notEqual(male[key].photos, female[key].photos);
      assert.notEqual(male[key].photos, wire.report.setup[key].photos);
      assert.notEqual(female[key].photos, wire.report.setup[key].photos);
    }
  }
  const selected = storyFromReply(edited, quiz, frames);
  assert.ok(selected.branch === "high");
  assert.equal(selected.excuse.text, text);
  assert.deepEqual(selected.partner, wire.report.partners.female?.partner);
});

test("encoding rejects divergent setup wording, receipt and citations instead of dropping a candidate's changes", () => {
  for (const key of ["message", "clock", "source"]) {
    const { playback } = high();
    assert.ok(playback.report.branch === "high" && playback.report.partners.female);
    const other = playback.report.partners.female;
    if (key === "message") other.excuse.text = "I just found the membership card.";
    if (key === "clock") other.readTime = "10:05";
    if (key === "source") other.reaction.photos = [2];
    assert.throws(() => writerDraft(playback));
  }
});

test("mixed writer and playback fields and malformed unselected candidates fail closed", () => {
  const { wire, playback } = high();
  const { setup, partners } = wire.report;
  assert.ok(partners.female && partners.best === "male");
  const mixed = { ...playback, report: { ...playback.report, setup } };
  assert.throws(() => validateReply(mixed, quiz, frames));
  for (const candidate of [
    { ...partners.female, excuse: setup.excuse },
    { ...partners.female, clue: { text: "The wrong photograph.", photos: [3] } },
    { ...partners.female, secondClue: { text: "Call 555-123-4567.", photos: [1] } },
  ]) {
    const report = { ...wire.report, partners: { ...partners, female: candidate } };
    assert.throws(() => decodeWriter({ ...wire, report }, quiz, frames));
  }
  assert.throws(() => decodeWriter({ ...wire, report: { ...wire.report, partners: {
    male: partners.male, female: partners.female,
  } } }, quiz, frames));
  const low = fixture(49, frames.length);
  assert.deepEqual(writerDraft(decodeWriter(low, quiz, frames)), low);
  assert.throws(() => decodeWriter({ ...low, report: { ...low.report, setup } }, quiz, frames));
});

test("the editor schema binds title and prose lengths, shared keys and candidate-specific fields", () => {
  const { playback } = high();
  const schema = editorSchema(playback);
  const edit = (field: string, text: string) => ({ edits: [{ field, text }] });
  for (const field of ["typeTitle", "male_partnerTitle", "female_partnerTitle"]) {
    assert.ok(matches(edit(field, "x".repeat(40)), schema));
    assert.equal(matches(edit(field, "x".repeat(41)), schema), false);
  }
  for (const field of ["excuse", "reaction", "alibi", "male_clue", "female_secondClue"]) {
    assert.ok(matches(edit(field, "x".repeat(160)), schema));
    assert.equal(matches(edit(field, "x".repeat(161)), schema), false);
  }
  for (const field of ["male_excuse", "female_reaction", "male_alibi", "readTime", "best", "score", "setup"]) {
    assert.equal(matches(edit(field, "A replacement."), schema), false);
    assert.throws(() => reviewedReply(playback, edit(field, "A replacement."), quiz, frames));
  }
  assert.equal(matches(edit("female_clue", "An extra clue."), editorSchema(high("Male").playback)), false);
});
