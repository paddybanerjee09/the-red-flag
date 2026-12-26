import assert from "node:assert/strict";
import test from "node:test";
import { cases, exampleFor } from "./luna-rehearsal.ts";
import { checkWatch } from "./luna-watch.ts";

function gym(watch: 3 | 4) {
  const report = exampleFor(cases[watch === 3 ? 1 : 3]);
  const observations = [1, 2, 3, 4, 5].map(photo => ({
    photo, imageQuality: "adequate",
    features: photo === watch ? [{ id: "watch_visible", confidence: 0.8 }] : [],
    customObjects: [] as { label: string; confidence: number }[],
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

test("missing, weak or uncited watch evidence leaves the comparison inconclusive", () => {
  const reply = gym(3);
  reply.report.references = [];
  reply.report.partners.male!.references = [];
  assert.equal(checkWatch(cases[1], reply), false);
  reply.observations[2].features[0].confidence = 0.79;
  assert.equal(checkWatch(cases[3], reply), false);
  reply.observations[2].features = [];
  assert.equal(checkWatch(cases[1], reply), false);
});

test("watch checks include custom labels, arrangements and both kinds of role references", () => {
  const reply = gym(3);
  reply.observations[2].features = [];
  reply.observations[2].customObjects.push({ label: "Gold watch", confidence: 0.88 });
  reply.report.references = [];
  const candidate = reply.report.partners.male!;
  candidate.references = [];
  candidate.role.titleCueRefs = [{ detail: "Gold watch beside towel", photo: 3 }];
  assert.equal(checkWatch(cases[1], reply), true);
  assert.throws(() => checkWatch(cases[3], reply), /watch observation/);
  candidate.role.titleCueRefs[0].photo = 4;
  assert.throws(() => checkWatch(cases[1], reply), /watch citation/);
  candidate.role.titleCueRefs = [];
  reply.report.type.lineCueRefs = [{ detail: "Gold watch", photo: 4 }];
  assert.throws(() => checkWatch(cases[1], reply), /watch citation/);
});
