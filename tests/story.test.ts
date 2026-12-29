import assert from "node:assert/strict";
import test from "node:test";
import { clockText, resultRows, shareRows } from "../app/results.ts";
import { renderText } from "../app/story.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { fixture } from "./story-fixture.mjs";

const frames = [1, 2].map(i => ({ photoId: String(i), framing: "square" as const, faces: 1, brightness: "medium" as const }));
const quiz = { name: "Alex", relationship: "Partner", gender: "Other", attraction: "Both", age: 28 };
function example(score: number, relationship = quiz.relationship, attraction = quiz.attraction) {
  return storyFromReply(fixture(score, frames.length, attraction, relationship), { ...quiz, attraction, relationship }, frames);
}

test("six results use the accepted branch, with the same values on each export", () => {
  for (const score of [0, 49, 50, 100]) {
    const story = example(score);
    const rows = resultRows(story);
    assert.deepEqual(rows.map(row => row.id), score < 50
      ? ["score", "comparison", "invitations", "archetype", "breakdown", "demand"]
      : ["score", "excuse", "caught", "credibility", "type", "partner"]);
    assert.equal(rows[0].value, score + "/100");
    assert.deepEqual(shareRows(story, "cover", true), []);
    for (const row of rows) {
      assert.deepEqual(shareRows(story, row.id, true), [row]);
      assert.ok(row.line && row.value && row.photos.length);
    }
    assert.deepEqual(shareRows(story, "summary", true), rows);
    if (story.branch === "low") {
      assert.equal(rows.at(-1)!.value, story.demand.at(-1) + "%");
      assert.deepEqual(rows.at(-1)!.photos, [2]);
      assert.ok(!rows.some(row => /cheating with|alibi|caught/i.test(row.label)));
      for (const n of [0, 1, 10]) {
        story.invitations = n;
        assert.equal(resultRows(story)[2].value, n + (n === 1 ? " invitation" : " invitations"));
      }
    } else {
      assert.ok(rows[1].value.includes(story.excuse.text));
      assert.ok(rows[3].line.includes(story.excuse.text));
      assert.ok(rows[3].line.includes(story.alibi.text));
      assert.deepEqual(rows[2].photos, [2, 1]);
      assert.equal(rows.at(-1)!.value, story.partner.title);
    }
  }
});

test("player and hidden-name exports address every relationship without changing agreement", () => {
  for (const relationship of ["Self", "Partner", "Spouse", "Ex", "Talking Stage/Situationship", "Undisclosed", "A friend"]) {
    const self = relationship === "Self";
    for (const score of [26, 73]) {
      const story = example(score, relationship);
      story.type.title = "{Their} Last Resort";
      story.type.line.text = "{Name} brought {their} own book.";
      const rows = resultRows(story);
      assert.equal(rows[0].question, self ? "How likely are you to cheat?" : "How likely is Alex to cheat?");
      assert.match(rows[0].line, self ? /^You brought/ : /^Alex brought/);
      assert.ok(rows.some(row => row.value === (self ? "Your" : "Alex’s") + " Last Resort"));
      assert.ok(rows.some(row => row.line === (self ? "You brought your own book." : "Alex brought Alex’s own book.")));
      assert.doesNotMatch(JSON.stringify(shareRows(story, "summary", false)), /Alex|\{(?:name|their)\}|the (?:subject|individual|target)/i);
      for (const row of rows) assert.doesNotMatch(JSON.stringify(shareRows(story, row.id, false)), /Alex/);
    }
  }
  assert.equal(renderText("{Name}", { ...quiz, name: "$&{their}<input>" }), "$&{their}<input>");
});

test("the selected anonymous character alone reaches the transcript and PNG", () => {
  for (const attraction of ["Both", "Male", "Female", "Other"]) {
    const story = example(79, "A friend", attraction);
    const visible = JSON.stringify(shareRows(story, "summary", true));
    assert.ok(!("partners" in story));
    if (attraction === "Female") {
      assert.match(visible, /Book Club Chair/);
      assert.doesNotMatch(visible, /Night Librarian/);
    } else {
      assert.match(visible, /Night Librarian/);
      assert.doesNotMatch(visible, /Book Club Chair/);
    }
  }
  assert.equal(clockText("00:01"), "12:01 a.m.");
  assert.equal(clockText("12:43"), "12:43 p.m.");
  assert.equal(clockText("23:59"), "11:59 p.m.");
});
