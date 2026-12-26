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
  data.report.scoreLine.photos = [2, 1, 1, 3, 4];
  data.report.partners.male.reply.text = "  “I was returning the umbrella.”  ";
  const checked = expandCompact(data, quiz, frames);
  assert.ok(!JSON.stringify(checked).includes("Alex"));
  const story = storyFromReply(checked, quiz, frames);
  assert.deepEqual(story.sources.score?.line, [
    { photo: 1, details: ["Wristwatch"] }, { photo: 2, details: ["High brightness"] },
    { photo: 3, details: ["Blue umbrella"] }, { photo: 4, details: ["Landscape framing"] },
  ]);
  assert.deepEqual(story.sources.spot?.line, [{ photo: 5, details: ["Portrait framing"] }]);
  assert.equal(story.excuse.firstPersonText, "I was returning the umbrella.");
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
