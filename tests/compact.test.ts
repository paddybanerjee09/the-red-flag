import test from "node:test";
import assert from "node:assert/strict";
import { outputLimit } from "../lib/photo/budget.ts";
import { compactInstructions, editorInstructions } from "../lib/photo/luna-prompt.ts";
import { compactSchema, expandCompact } from "../lib/photo/compact.ts";
import { replySchema, storyFromReply } from "../lib/photo/reply.ts";
import { editorRequest, validatePrivateBody, writerRequest } from "../lib/photo/report.ts";
import { compactFixture } from "./compact-fixture.ts";
import { writerDraft } from "../lib/photo/wire.ts";
import { frame, landscape, quiz } from "./luna-fixtures.ts";

for (const attraction of ["Male","Female","Both","Other"]) {
  test("strict compact and offline paths agree on both passes for " + attraction, () => {
    const profile = { ...quiz, attraction };
    const frames = [frame, landscape];
    const draft = compactFixture(2, attraction);
    const checked = expandCompact(writerDraft(draft), profile, frames);
    assert.deepEqual(compactSchema(profile, 2), replySchema(profile, 2));
    assert.deepEqual(checked, draft);
    const story = storyFromReply(draft, profile, frames);
    assert.ok(story.branch === "high");
    assert.equal(story.partner.title, attraction === "Female" ? "The Book Club Chair" : "The Night Librarian");
    assert.ok(!("partners" in story));
    const writer = writerRequest(profile, frames, [Buffer.from("image1"), Buffer.from("image2")], [null, {x:0.02,y:0.8}]);
    const editor = editorRequest(profile, checked);
    for (const body of [writer,editor]) {
      assert.ok(validatePrivateBody(body));
      assert.equal(body.reasoning.effort, "xhigh");
      assert.equal(body.max_output_tokens, outputLimit);
      assert.equal(body.store, false);
      assert.deepEqual(body.tools, []);
      assert.doesNotMatch(JSON.stringify(body), /photoId|landmarks|\.jpg|venue|checkInMinute|ambition|puzzle/);
      assert.equal(validatePrivateBody({ ...body, instructions: "write anything" }), false);
      assert.equal(validatePrivateBody({ ...body, max_output_tokens: (outputLimit + 1) as typeof body.max_output_tokens }), false);
    }
    assert.match(JSON.stringify(writer), /subjectPoint/);
    assert.doesNotMatch(JSON.stringify(editor), /subjectPoint|input_image|data:image/);
    assert.match(compactInstructions(attraction), /Moral conviction/);
    assert.match(editorInstructions, /actually funny/);
    assert.equal(editor.input[0].content.length, 1);
  });
}

test("writer separates the two shapes at the first report key and both passes request compact JSON", () => {
  const { anyOf: branches } = compactSchema(quiz, 5).properties.report;
  assert.deepEqual(branches.map(schema => schema.required[0]), ["branch", "branch"]);
  assert.deepEqual(branches.map(schema => schema.properties.branch.enum), [["high"], ["low"]]);
  assert.deepEqual(branches.map(({ properties: { score } }) => [score.minimum, score.maximum]), [[50, 100], [0, 49]]);
  const writer = compactInstructions(quiz.attraction);
  for (const instructions of [writer, editorInstructions]) assert.match(instructions, /minified JSON/);
  assert.match(editorInstructions, /Review only/);
  assert.doesNotMatch(editorInstructions, /Write one finished report/);
});
