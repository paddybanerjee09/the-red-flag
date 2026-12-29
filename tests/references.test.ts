import assert from "node:assert/strict";
import test from "node:test";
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
