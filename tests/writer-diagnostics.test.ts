import assert from "node:assert/strict";
import test from "node:test";
import { generateReport, type Inspection, type MockTransport } from "../lib/photo/report.ts";
import { frame, quiz } from "./luna-fixtures.ts";
import { complete } from "./mock-photo.ts";
import { fixture } from "./story-fixture.mjs";

function simulate(...replies: unknown[]) {
  const events: Inspection[] = [];
  const calls: string[] = [];
  const transport: MockTransport = async body => {
    calls.push(body.text.format.name);
    return replies.shift();
  };
  const result = generateReport(transport, quiz, [frame], [Buffer.from("synthetic frame")],
    new AbortController().signal, [null], 5000, "compact", event => events.push(event));
  return { events, calls, result };
}

const accepted = { stage: "writer", branch: "high" };
const calls = ["cheater_wrapped", "wrapped_review"];

test("both candidate clues allow grammatical final prepositions, including after review", async () => {
  const draft = fixture();
  assert.ok("partners" in draft.report);
  const candidates = draft.report.partners;
  assert.ok(candidates?.male && candidates.female);
  candidates.male.clue.text = "That’s who the second bookmark was for.";
  candidates.female.clue.text = "Guess who you left the card with.";
  candidates.male.secondClue.text = "You met at Gate A.";
  const text = "You know whose book you were looking at.";
  const run = simulate(complete(draft), complete({ edits: [{ field: "male_secondClue", text }] }));
  const { report } = await run.result;
  assert.ok(report.branch === "high" && report.partners.male);
  assert.equal(report.partners.male.secondClue.text, text);
  assert.deepEqual(run.calls, calls);
  assert.deepEqual(run.events, [accepted, { stage: "editor", branch: "high" }]);
});

test("unsafe writing in an unselected candidate stops the writer with only a local field and category", async () => {
  for (const [text, issue] of [
    ["I called 555-123-4567.", "private-detail"],
    ["Alex took the evening shift.", "literal-name"],
    ["The **unpublished** edition.", "unsafe-copy"],
  ]) {
    const draft = fixture();
    assert.ok("partners" in draft.report);
    const other = draft.report.partners.female;
    assert.ok(other);
    other.clue.text = text;
    const run = simulate(complete(draft));
    await assert.rejects(run.result);
    assert.deepEqual(run.calls, [calls[0]]);
    assert.deepEqual(run.events, [{ ...accepted, issue, field: "female_clue" }]);
  }
});

test("editor diagnostics distinguish rejected prose from an untrusted patch key without echoing either", async () => {
  for (const [field, issue, expectedField] of [
    ["male_clue", "unsafe-copy", "male_clue"],
    ["untrusted-private-key", "edit-format", undefined],
  ]) {
    const review = { edits: [{ field, text: "A [private](https://example.org) link." }] };
    const run = simulate(complete(fixture()), complete(review));
    await assert.rejects(run.result);
    assert.deepEqual(run.calls, calls);
    assert.deepEqual(run.events, [accepted, { stage: "editor", branch: "high", issue, field: expectedField }]);
  }
});

test("incomplete generations stop exactly at the affected pass and never log partial responses", async () => {
  const partial = { status: "incomplete", output: [{ type: "message", text: "Unreleased report text" }] };
  for (const stage of ["writer", "editor"]) {
    const writer = stage === "writer";
    const run = writer ? simulate(partial) : simulate(complete(fixture()), partial);
    await assert.rejects(run.result);
    assert.deepEqual(run.calls, writer ? [calls[0]] : calls);
    assert.deepEqual(run.events, [...(writer ? [] : [accepted]), {
      stage, branch: writer ? undefined : "high", issue: "report-incomplete", field: undefined,
    }]);
  }
});

test("untrusted branch tags and malformed JSON cannot enter writer diagnostics", async () => {
  const malformed = complete(null);
  malformed.output[0].content[0].text = "private fragment";
  for (const [response, issue] of [
    [complete({ report: { branch: "private branch" } }), "structure"],
    [malformed, "json"],
  ] as const) {
    const run = simulate(response);
    await assert.rejects(run.result);
    assert.deepEqual(run.events, [{ stage: "writer", branch: undefined, issue, field: undefined }]);
    assert.deepEqual(run.calls, [calls[0]]);
  }
});
