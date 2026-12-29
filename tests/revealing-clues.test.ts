import assert from "node:assert/strict";
import test from "node:test";
import { reviewedReply } from "../lib/photo/editor.ts";
import { revealingClues, WritingError } from "../lib/photo/references.ts";
import { editorRequest, validatePrivateBody } from "../lib/photo/report.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { compactFixture } from "./compact-fixture.ts";
import { frame, quiz } from "./luna-fixtures.ts";

test("the editor can repair a literal role in a clue before release", () => {
  const draft = compactFixture();
  assert.ok(draft.report.branch === "high");
  draft.report.partners.male!.secondClue.text = "Ask a night-librarian about the return slot.";
  const request = editorRequest(quiz, draft);
  assert.ok(validatePrivateBody(request));
  const data = request.input[0].content[0];
  assert.ok(data.type === "input_text");
  const body = JSON.parse(data.text);
  assert.deepEqual(body.spoilers, ["male_secondClue"]);
  data.text = JSON.stringify({ ...body, spoilers: ["private text"] });
  assert.equal(validatePrivateBody(request), false);
  const issue = (error: unknown) => error instanceof WritingError &&
    error.issue === "revealing-clue" && error.field === "male_secondClue";
  assert.throws(() => storyFromReply(draft, quiz, [frame]), issue);
  assert.throws(() => reviewedReply(draft, { edits: [] }, quiz, [frame]), issue);
  const fixed = reviewedReply(draft, { edits: [
    { field: "male_secondClue", text: "He can waive your overdue fine after closing." },
  ] }, quiz, [frame]);
  assert.deepEqual(revealingClues(fixed.report), []);
  assert.ok(fixed.report.branch === "high");
  assert.deepEqual(fixed.report.partners.male!.secondClue.photos, draft.report.partners.male!.secondClue.photos);
  assert.deepEqual(fixed.report.partners.male!.partner, draft.report.partners.male!.partner);
});

test("match whole role names only and reject spoilers introduced by the editor in either pool", () => {
  const draft = compactFixture();
  assert.ok(draft.report.branch === "high");
  const candidate = draft.report.partners.female!;
  candidate.partner.title = "An Editor";
  candidate.clue.text = "The editorial team works nights.";
  assert.deepEqual(revealingClues(draft.report), []);
  assert.throws(() => reviewedReply(draft, { edits: [
    { field: "female_clue", text: "An EDITOR approved the chapter." },
  ] }, quiz, [frame]), (error: unknown) => error instanceof WritingError &&
    error.issue === "revealing-clue" && error.field === "female_clue");
});
