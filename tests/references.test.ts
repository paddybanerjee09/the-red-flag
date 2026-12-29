import assert from "node:assert/strict";
import test from "node:test";
import { reviewedReply } from "../lib/photo/editor.ts";
import { storyFromReply, validateReply } from "../lib/photo/reply.ts";
import { editable } from "../lib/photo/references.ts";
import { frame, landscape, quiz } from "./luna-fixtures.ts";
import { fixture } from "./story-fixture.mjs";

for (const score of [49,50]) test("every source is bound to an ordered observation at " + score, () => {
  const frames = [frame, landscape];
  const draft = validateReply(fixture(score,2), quiz, frames);
  for (const parse of [validateReply, storyFromReply]) {
    for (const observations of [[],draft.observations.slice().reverse(),[draft.observations[0], draft.observations[0]],
      [{photo:1,detail:"<html>"},draft.observations[1]]]) {
      assert.throws(() => parse({...draft,observations},quiz,frames));
    }
    for (const line of editable(draft.report).lines.values()) {
      const sources = line.photos;
      for (const photos of [[],[0],[3],[1,1],[2.5],[1,2,1]]) {
        line.photos = photos;
        assert.throws(() => parse(draft,quiz,frames));
      }
      line.photos = [1,2];
      assert.doesNotThrow(() => parse(draft,quiz,frames));
      line.photos = sources;
    }
  }
});

test("all candidate writing is checked even for an unselected pool", () => {
  const draft = validateReply(fixture(),quiz,[frame]);
  const high = draft.report;
  assert.ok(high.branch === "high" && high.partners.female);
  for (const text of ["Alex has a secret.","The subject wants attention.","https://test.com.","<div>bad</div>.",
    "An unfinished clause","Photo 1 said hello.","A {bad} reference.","A spurious 51%.","x".repeat(160) + ".",
    high.scoreLine.text,"{Name} were there."]) {
    high.partners.female.reaction.text = text;
    assert.throws(() => validateReply(draft,quiz,[frame]));
  }
  high.partners.female.reaction.text = "A fair point.";
  high.partners.female.excuse.text = "Somebody else did it.";
  assert.throws(() => validateReply(draft,quiz,[frame]));
});

test("alternative partners can share a setup without repeating a visible payoff", () => {
  const draft = validateReply(fixture(), quiz, [frame]);
  const high = draft.report;
  assert.ok(high.branch === "high" && high.partners.male && high.partners.female);
  const { male, female } = high.partners;
  for (const key of ["excuse","reaction","alibi"] as const) female[key] = structuredClone(male[key]);
  assert.doesNotThrow(() => reviewedReply(draft, { edits: [] }, quiz, [frame]));
  assert.throws(() => reviewedReply(draft, {
    edits: [{field:"female_reaction", text: female.alibi.text}],
  }, quiz, [frame]));
  female.clue.text = male.clue.text;
  assert.throws(() => validateReply(draft, quiz, [frame]));
});

test("contact and location details are withheld across both branches and observations", () => {
  for (const text of [
    "I went to 123 Main St.", "I returned it to 42B South Oak Avenue.", "I took ２１ Baker Rd.",
    "I called 555-123-4567.", "I rang +1 (555) 010 1234.", "I dialled ５５５．０１２３.",
    "I met them at 45.1234, -76.3210.", "I stopped at 51.5021 / −0.1234.", "I reached 38.321° N.",
    "I waited at 45°12′48″N.",
  ]) {
    const high = validateReply(fixture(75), quiz, [frame]);
    const low = validateReply(fixture(35), quiz, [frame]);
    assert.ok(high.report.branch === "high" && high.report.partners.female && low.report.branch === "low");
    high.report.partners.female.excuse.text = text;
    low.observations[0].detail = text;
    for (const parse of [validateReply, storyFromReply]) {
      assert.throws(() => parse(high, quiz, [frame]), text);
      assert.throws(() => parse(low, quiz, [frame]), text);
    }
    low.observations[0].detail = "An open book";
    low.report.caption.text = text;
    assert.throws(() => validateReply(low, quiz, [frame]), text);
  }
});

test("hiding the name cannot leave distinctive literal parts in the draft or editor output", () => {
  const profile = { ...quiz, name: "Robin Gray" };
  const draft = validateReply(fixture(77, 1, "Both", "Partner"), profile, [frame]);
  assert.ok(draft.report.branch === "high" && draft.report.partners.male);
  for (const text of ["I sent Robin my whole schedule.", "I took GRAY’s shift.", "I saw Ｒｏｂｉｎ on my way out."]) {
    assert.throws(() => reviewedReply(draft, { edits: [{ field: "male_excuse", text }] }, profile, [frame]));
    const previous = draft.report.partners.male.excuse.text;
    draft.report.partners.male.excuse.text = text;
    assert.throws(() => validateReply(draft, profile, [frame]), text);
    draft.report.partners.male.excuse.text = previous;
  }
  draft.report.type.title = "The Gray Collection";
  assert.throws(() => storyFromReply(draft, profile, [frame]));
});

test("dialogue has a single set of presentation quotes and still permits ordinary speech", () => {
  const draft = validateReply(fixture(78), quiz, [frame]);
  assert.ok(draft.report.branch === "high" && draft.report.partners.female);
  const excuse = draft.report.partners.female.excuse;
  for (const text of ['"I declined."', "‘I had a question.’", "“I left early.”", "I was working.”", "“I had to go."]) {
    excuse.text = text;
    assert.throws(() => validateReply(draft, quiz, [frame]), text);
  }
  for (const name of ["I", "A", "A. Robin", "Will Gray", "May King", "Robin Gray"]) {
    excuse.text = "I’m on my way. I will check 2 books at 22:08 and may return 3 by 23:15.";
    assert.doesNotThrow(() => validateReply(draft, { ...quiz, name }, [frame]), name);
    excuse.text = "I’m watching the robins from the florist’s window.";
    assert.doesNotThrow(() => validateReply(draft, { ...quiz, name }, [frame]), name);
  }
});
