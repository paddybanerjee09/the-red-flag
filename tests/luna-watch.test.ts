import assert from "node:assert/strict";
import test from "node:test";
import { cases, exampleFor } from "./luna-rehearsal.ts";
import { checkWatch } from "./luna-watch.ts";

function gym(watch: 3 | 4) {
  const report = exampleFor(cases[watch === 3 ? 1 : 3]);
  const observations = [1, 2, 3, 4, 5].map(photo => ({
    photo, detail: photo === watch ? "A wristwatch" : "A bench",
  }));
  return { observations, report };
}

test("even internally consistent reports cannot swap the two gym drawings", () => {
  assert.equal(checkWatch(cases[1], gym(3)), true);
  assert.equal(checkWatch(cases[3], gym(4)), true);
  assert.throws(() => checkWatch(cases[1], gym(4)), /watch observation/);
  assert.throws(() => checkWatch(cases[3], gym(3)), /watch observation/);
  assert.throws(() => checkWatch(cases[0], gym(3)), /watch observation/);
});

test("a missing watch stays inconclusive and a wrong photo is rejected", () => {
  const reply = gym(3);
  assert.ok(reply.report.branch === "low");
  reply.report.breakdown[0].line.photos = [4];
  assert.throws(() => checkWatch(cases[1], reply), /watch citation/);
  reply.report.breakdown[0].line.text = "The bench has had enough.";
  assert.equal(checkWatch(cases[1], reply), false);
});
