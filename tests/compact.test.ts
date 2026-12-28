import assert from "node:assert/strict";
import test from "node:test";
import { compactSchema, expandCompact } from "../lib/photo/compact.ts";
import { compactInstructions } from "../lib/photo/luna-prompt.ts";
import { generateReport } from "../lib/photo/report.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { compactFixture } from "./compact-fixture.ts";
import { frame, landscape, quiz } from "./luna-fixtures.ts";
import { complete } from "./mock-photo.ts";

test("the private schema and player agree for every requested pool and batch length", () => {
  for (const attraction of ["Male", "Female", "Both", "Other"]) {
    const answers = { ...quiz, attraction };
    for (let count = 1; count <= 5; count++) {
      const frames = Array.from({ length: count }, (_, i) => i % 2 ? landscape : frame);
      const data = compactFixture(count);
      const { male, female } = data.report.partners;
      const partners = attraction === "Male" ? { male } : attraction === "Female" ? { female } : data.report.partners;
      const schema = compactSchema(answers, count);
      const shared = attraction === "Both" || attraction === "Other";
      assert.deepEqual(schema.properties.report.properties.scoreLine.required, ["photos", "text"]);
      const opener = schema.properties.report.properties.scoreLine.properties.text;
      assert.ok("pattern" in opener);
      assert.equal(opener.pattern, "[.!?]$");
      assert.equal(compactInstructions(attraction).includes("ONE shared premise"), shared);
      assert.equal(schema.properties.report.properties.credibilityLine.properties.text.description.includes("ONE excuse only"), shared);
      assert.deepEqual(schema.properties.report.properties.partners.required.sort(), Object.keys(partners).sort());
      assert.equal(schema.properties.report.properties.scoreLine.properties.photos.items.maximum, count);
      const result = expandCompact({ ...data, report: { ...data.report, partners } }, answers, frames);
      const story = storyFromReply(result, answers, frames);
      assert.equal(story.score, data.report.score);
      assert.equal(story.type.title, "The Playboy");
      assert.equal(story.partner.title, attraction === "Female" ? "The Archivist" : "The Tech Bro");
      assert.equal(story.excuse.readTime, attraction === "Female" ? "22:20" : "00:00");
      assert.deepEqual(story.sources.spot?.line, [{ photo: count, details: ["Book"] }]);
    }
  }
});

test("optional labels are filtered independently while source numbers follow the selected order", () => {
  const data = compactFixture(5);
  const frames = [frame, landscape, frame, landscape, frame];
  data.observations = [
    { detail: " WriStWatch ", context: "framing", confidence: 0.97 },
    { detail: "Book", context: "brightness", confidence: 0.79 },
    { detail: "blue umbrella", context: "brightness", confidence: 0.8 },
    { detail: "Alex", context: "framing", confidence: 0.85 },
    { detail: null, context: "framing", confidence: 0 },
  ];
  data.report.scoreLine.photos = [2, 1];
  data.report.caughtLine.photos = [3];
  data.report.credibilityLine.photos = [4];
  data.report.partners.male.reply.text = "  “I was returning the umbrella.”  ";
  const checked = expandCompact(data, quiz, frames);
  assert.ok(!JSON.stringify(checked).includes("Alex"));
  const story = storyFromReply(checked, quiz, frames);
  assert.deepEqual(story.sources.score?.line, [
    { photo: 1, details: ["Wristwatch"] }, { photo: 2, details: ["High brightness"] },
  ]);
  assert.deepEqual(story.sources.caught?.line, [{ photo: 3, details: ["Blue umbrella"] }]);
  assert.deepEqual(story.sources.credibility?.line, [{ photo: 4, details: ["Landscape framing"] }]);
  assert.deepEqual(story.sources.spot?.line, [{ photo: 5, details: ["Portrait framing"] }]);
  assert.equal(story.excuse.firstPersonText, "I was returning the umbrella.");
});

test("the opener needs a photo and a comparison stops at two frames", () => {
  const fields = compactSchema(quiz, 3).properties.report.properties;
  assert.equal(fields.scoreLine.properties.photos.minItems, 1);
  assert.equal(fields.scoreLine.properties.photos.maxItems, 2);
  assert.equal(fields.type.properties.photos.maxItems, 1);
  const data = compactFixture(3);
  const check = () => expandCompact(data, quiz, [frame, landscape, frame]);
  data.report.type.photos = [1, 2];
  assert.throws(check);
  data.report.type.photos = [1];
  data.report.scoreLine.photos = [];
  assert.throws(check);
  data.report.scoreLine.photos = [1, 2, 3];
  assert.throws(check);
  data.report.scoreLine.photos = [2, 2];
  assert.equal(storyFromReply(check(), quiz, [frame, landscape, frame]).sources.score?.line.length, 1);
  data.report.partners.female.payoff.photos = [1, 2, 3];
  assert.throws(check);
});

test("longer private copy survives intact, but cut-off prose never reaches the player", () => {
  const data = compactFixture();
  const check = () => expandCompact(data, quiz, [frame]);
  const full = "A".repeat(158) + "𐐀.";
  assert.equal(Array.from(full).length, 160);
  data.report.credibilityLine.text = full;
  data.report.partners.male.alibi.text = "A".repeat(60);
  const story = storyFromReply(check(), quiz, [frame]);
  assert.equal(story.credibilityLine, full);
  assert.equal(story.scene.alibi, "A".repeat(60));
  const { male } = data.report.partners;
  for (const field of [data.report.scoreLine, data.report.caughtLine, data.report.credibilityLine,
    male.reply, male.reaction, male.payoff]) {
    const original = field.text;
    for (const bad of ["I only needed a", "I only needed a.", "I was just...", "I was just…", full.slice(0, -1) + "x."]) {
      field.text = bad;
      assert.throws(check);
    }
    field.text = original;
  }
  for (const role of [data.report.type, male.role]) {
    const original = role.line;
    role.line = "Always asks for the";
    assert.throws(check);
    role.line = original;
  }
});

test("Unicode display wraps become spaces before the same server and browser checks", () => {
  const data = compactFixture();
  data.report.scoreLine.text = "One\u2028observation. Two   \u2029  explanations.";
  data.report.caughtLine.text = "“The return\u2028\u2029was recorded.”";
  data.report.partners.female.reply.text = "I\u2028was at the library.";
  const checked = expandCompact(data, quiz, [frame]);
  assert.equal(checked.report.partners.female?.excuse.firstPersonText, "I was at the library.");
  const story = storyFromReply(checked, quiz, [frame]);
  assert.equal(story.scoreLine, "One observation. Two explanations.");
  assert.equal(story.caughtLine, "The return was recorded.");
  assert.doesNotMatch(JSON.stringify(checked), /[\u2028\u2029]/u);
  for (const line of [
    "Call 555\u2028123 4567.", "See\u2029Alex.", "\u2028", "Wrong\u202Eformat.", "Broken\uD800.",
    "A\nline.", "Hidden\u0000text.", "Wrap\u2028<em>here</em>.", "Photo\u20282 is missing.",
  ]) {
    data.report.scoreLine.text = line;
    assert.throws(() => expandCompact(data, quiz, [frame]));
  }
});

test("one invalid candidate, score, position, unsafe line or clock still withholds the entire report", () => {
  const edits: ((v: ReturnType<typeof compactFixture>) => void)[] = [
    data => { data.report.score = 101; },
    data => { data.report.credibility = 1.5; },
    data => { data.report.caughtLine.text = "See Alex in the background."; },
    data => { data.report.credibilityLine.text = "Photo 2 contains the evidence."; },
    data => { data.report.partners.female.payoff.text = "Call 555 123 4567."; },
    data => { data.report.partners.female.reaction.text = "His receipt was missing."; },
    data => { data.report.partners.male.alibi.text = "Returning her keys"; },
    data => { data.report.partners.female.role.title = "The Gym Guy"; },
    data => { data.report.partners.male.role.title = "The Opportunist"; },
    data => { data.report.type.line = "https://example.invalid/"; },
    data => { data.report.partners.male.reply.text = "I was\nreading."; },
    data => { data.report.type.photos = []; },
    data => { data.report.partners.male.payoff.photos = [0]; },
    data => { data.report.partners.male.checkInMinute = 1440; },
    data => { data.report.partners.male.minutesUntilRead = 0; },
    data => { data.report.partners.female.minutesUntilRead = 121; },
    data => { data.report.partners.best = "unknown"; },
    data => { data.observations.length = 0; },
    data => { data.observations[0].confidence = 2; },
    data => { Object.assign(data.report.type, { extra: "untrusted" }); },
  ];
  for (const edit of edits) {
    const data = compactFixture();
    edit(data);
    assert.throws(() => expandCompact(data, quiz, [frame]));
  }
});

test("the writer receives only the chosen positions, and commentary cannot replace a final answer", async () => {
  const { output: [message] } = complete(compactFixture(2));
  const [part] = message.content;
  const commentary = { ...message, phase: "commentary", content: [{ ...part, text: "Private" }] };
  const final = { ...message, phase: "final_answer", content: [
    { ...part, text: part.text.slice(0, 20) }, { ...part, text: part.text.slice(20) },
  ] };
  const run = (output: unknown[]) => generateReport(async body => {
    assert.equal(body.instructions, compactInstructions(quiz.attraction));
    assert.equal(body.reasoning.effort, "medium");
    assert.match(body.instructions, /Never switch to a larger or clearer face/);
    assert.match(body.instructions, /Exclude objects worn, held or used by anyone else/);
    assert.match(body.instructions, /Omit all gendered pronouns/);
    assert.match(body.instructions, /Never borrow a title from a different pool/);
    assert.match(body.instructions, /Leave handheld devices out of group observations/);
    assert.match(body.instructions, /Leave out quotation marks, street addresses, coordinates and contact details/);
    assert.doesNotMatch(body.instructions, /authored fallback description/);
    assert.deepEqual(body.text.format.schema, compactSchema(quiz, 2));
    const marker = body.input[0].content[3];
    assert.ok(marker.type === "input_text");
    assert.deepEqual(JSON.parse(marker.text).subjectPoint, { xPercent: 75, yPercent: 23 });
    return { status: "completed", output };
  }, quiz, [frame, { ...landscape, faces: 0 }], [Buffer.from("a"), Buffer.from("b")],
  new AbortController().signal, [null, { x: 0.75, y: 0.23 }], 5000, "compact");
  const result = await run([commentary, final]);
  assert.ok(!JSON.stringify(result).includes("Private"));
  for (const invalid of [[commentary], [final, final], [{ ...message, phase: "other" }]]) {
    await assert.rejects(run(invalid));
  }
});
