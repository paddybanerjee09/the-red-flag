import assert from "node:assert/strict";
import test from "node:test";
import { generateReport, type MockTransport } from "../lib/photo/report.ts";
import { ReportFailure } from "../lib/photo/report-failure.ts";
import { frame, quiz } from "./luna-fixtures.ts";
import { fixture } from "./story-fixture.mjs";
import { complete } from "./mock-photo.ts";

function run(transport: MockTransport, timeout = 1000) {
  return generateReport(transport, quiz, [frame], [Buffer.from("image")], new AbortController().signal, [null], timeout);
}
test("only a complete review releases the report, preserving all other bytes", async () => {
  for (const score of [0,49,50,100]) {
    const draft = fixture(score);
    for (const edits of [[],[{field:"scoreLine",text:"The book was due yesterday."}]]) {
      const calls: string[] = [];
      const result = await run(async body => {
        calls.push(body.text.format.name);
        return complete(calls.length === 1 ? draft : {edits});
      });
      assert.deepEqual(calls, ["cheater_wrapped","wrapped_review"]);
      const expected = structuredClone(draft);
      if (edits.length) expected.report.scoreLine.text = edits[0].text;
      assert.deepEqual(result,expected);
    }
  }
});
test("reject unauthorized patches, contradictions, truncations, refusals and invalid edits without retries",async () => {
  const edit = {field:"scoreLine",text:"Very specific."};
  for (const review of [null,{}, {edits:[],reason:"internal"},
    ...[[edit,edit],[{...edit,field:"score"}],[{...edit,field:"__proto__"}],[{...edit,photos:[2]}],
      [{...edit,text:"The target was clever."}],[{...edit,text:"Demand jumped to 80%."}],
      [{...edit,field:"caption",text:"Demand rose."}],[{...edit,field:"partyLine",text:"Nine parties."}]]
      .map(edits => ({edits}))]) {
    let calls = 0;
    await assert.rejects(run(async () => complete(++calls === 1 ? fixture(12) : review)));
    assert.equal(calls,2);
  }
  for (const response of [{status:"incomplete"}, {status:"completed",output:[
    {type:"message",role:"assistant",status:"completed",content:[{type:"refusal",refusal:"private"}]}]}]) {
    let calls = 0;
    await assert.rejects(run(async () => ++calls === 1 ? complete(fixture()) : response),ReportFailure);
    assert.equal(calls,2);
  }
});
test("an invalid draft stops before editing, a stalled editor cannot return a late result",async () => {
  let calls = 0;
  await assert.rejects(run(async () => { calls++; return complete({}); }));
  assert.equal(calls,1);
  const pending = Promise.withResolvers<unknown>();
  const timer = setTimeout(() => pending.resolve(complete({edits:[]})),200);
  await assert.rejects(run(async () => ++calls === 2 ? complete(fixture()) : pending.promise,20));
  clearTimeout(timer);
  pending.resolve(complete({edits:[]}));
  assert.equal(calls,3);
});
