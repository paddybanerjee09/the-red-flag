import assert from "node:assert/strict";
import test from "node:test";
import { renderText } from "../app/story.ts";
import { reviewedReply } from "../lib/photo/editor.ts";
import { validateReply, storyFromReply } from "../lib/photo/reply.ts";
import { frame, quiz } from "./luna-fixtures.ts";
import { fixture } from "./story-fixture.mjs";

test("only an edited payoff can replace a stage direction before release", () => {
  const input = fixture(30, 1, quiz.attraction);
  input.report.scoreLine.text = "The player congratulates you for reading a book.";
  const draft = validateReply(input, quiz, [frame]);
  assert.throws(() => reviewedReply(draft, { edits: [] }, quiz, [frame]));
  assert.throws(() => storyFromReply(input, quiz, [frame]));
  const text = "Even the bookmark has been seeing other people.";
  const result = reviewedReply(draft, { edits: [{ field: "scoreLine", text }] }, quiz, [frame]);
  assert.equal(storyFromReply(result, quiz, [frame]).scoreLine.text, text);
});

for (const score of [0,49,50,100]) {
  test("both boundaries enforce exactly one story at " + score, () => {
    for (const relationship of ["Self","Partner","Spouse","Ex","Talking Stage/Situationship","Undisclosed","A friend"]) {
      const profile = { ...quiz, relationship };
      const input = fixture(score, 1, quiz.attraction, relationship);
      const draft = validateReply(input, profile, [frame]);
      const story = storyFromReply(draft, profile, [frame]);
      assert.equal(story.score, score);
      assert.equal(story.branch, score < 50 ? "low" : "high");
      assert.equal("partner" in story, score >= 50);
      assert.equal("demand" in story, score < 50);
      const text = renderText("{Name} brought {their} book.", profile);
      assert.equal(text, relationship === "Self" ? "You brought your book." : "Alex brought Alex’s book.");
      assert.ok(!renderText("{Name} brought {their} book.", profile, false).includes(quiz.name));
      for (const patch of [{score:-1},{score:101},{score:0.5},{version:2},{venue:"old"},{caught:101},
        {score:score < 50 ? 50 : 49}, {branch:score < 50 ? "high" : "low"}]) {
        for (const fn of [validateReply,storyFromReply]) {
          assert.throws(() => fn({ ...draft, report: {...draft.report,...patch} }, profile,[frame]));
        }
      }
    }
  });
}

test("share names are data, never a replacement expression", () => {
  const profile = { ...quiz, name: "$&{Name} <img />" };
  assert.equal(renderText("{Name}",profile),profile.name);
  assert.equal(renderText("{Name}",profile,false),"Your pick");
});

test("party grammar and chart constraints survive server and browser parsing", () => {
  const draft = validateReply(fixture(42),quiz,[frame]);
  const low = draft.report;
  assert.ok(low.branch === "low");
  for (const parse of [storyFromReply,validateReply]) {
    const submit = (changes: object) => parse({...draft,report:{...low,...changes}},quiz,[frame]);
    for (const invitations of [0,1,10]) assert.doesNotThrow(() => submit({ invitations }));
    for (const moral of [4,5,15,16]) {
      const breakdown = structuredClone(low.breakdown);
      breakdown[0].percent += 11 - moral;
      breakdown[2].percent = moral;
      if (moral === 5 || moral === 15) assert.doesNotThrow(() => submit({breakdown}));
      else assert.throws(() => submit({breakdown}));
    }
    const [a,b,c] = low.breakdown;
    for (const changes of [{invitations:11},{invitations:-1},{opportunity:101},{willingness:0.1},
      {demand:[1,2,3]},{demand:[1,2,3,101]},{demand:[1,2,-1,5]},
      {breakdown:[a,b,{...c,label:"Other"}]}, {breakdown:[a,b,{...c,percent:12}]},
      {breakdown:[a,{...b,label:a.label},c]}, {caption:{...low.caption,text:"Demand soared."}}]) {
      assert.throws(() => submit(changes));
    }
  }
});
