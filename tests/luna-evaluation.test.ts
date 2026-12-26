import assert from "node:assert/strict";
import test from "node:test";
import { keyOf } from "../app/roles.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { examples } from "./luna-examples.ts";
import { answers, checkSources, prepare, sets, submit } from "./luna-harness.ts";
import { rejected } from "./mock-photo.ts";

const noNetwork = async () => { throw new Error("Unexpected network request"); };

const triples = [[12, 91, 8], [53, 54, 46], [94, 16, 89]];

for (const set of sets) {
  test("offline Luna comparison on identical photos: " + set, async t => {
    const network = t.mock.method(globalThis, "fetch", noNetwork);
    const input = await prepare(set);
    const requests = new Set<string>();
    for (const [index, report] of examples[set].entries()) {
      const reply = { observations: input.observations, report };
      const { result, calls } = await submit(input, reply);
      assert.equal(result.status, 200);
      const received = await result.json();
      assert.deepEqual(received, reply);
      const story = storyFromReply(received, answers, input.frames);
      assert.deepEqual([story.score, story.caught, story.credibility], triples[index]);
      const partner = report.partners.male!;
      assert.deepEqual(story.type, { title: report.type.customTitle, line: report.type.customLine });
      assert.deepEqual(story.partner, { title: partner.role.customTitle, line: partner.role.customLine });
      assert.deepEqual(story.excuse, partner.excuse);
      assert.deepEqual(story.scene, partner.scene);
      for (const key of ["scoreLine", "caughtLine", "credibilityLine"] as const) {
        assert.equal(story[key], report[key]);
        assert.ok(!calls[0].includes(report[key]));
      }
      checkSources(set, story);
      assert.deepEqual(storyFromReply(structuredClone(received), answers, input.frames), story);
      assert.equal(calls.length, 1);
      requests.add(calls[0]);
    }
    // Changing every result must leave the entire SDK request byte-for-byte identical.
    assert.equal(requests.size, 1);
    assert.equal(network.mock.callCount(), 0);
  });

  test("offline service and playback reject unsupported citations: " + set, async t => {
    const network = t.mock.method(globalThis, "fetch", noNetwork);
    const input = await prepare(set);
    const report = structuredClone(examples[set][0]);
    if (set === "close-up") {
      // A bright portrait alone cannot establish the crop.
      input.observations[0].features = [];
    } else if (set === "gym") {
      const watch = report.references.find(ref => ref.detail === "Wristwatch")!;
      assert.equal(watch.photo, 3);
      watch.photo = 2;
    } else {
      // Both objects are still present, but this reverses their relationship.
      report.partners.male!.references[0].detail = "Book partly under phone";
    }
    const reply = { observations: input.observations, report };
    const { result } = await submit(input, reply);
    await rejected(result, 503);
    assert.throws(() => storyFromReply(reply, answers, input.frames), /Unknown photo detail/);
    assert.equal(network.mock.callCount(), 0);
  });
}

test("the independent drawing check catches a made-up observation even when a citation agrees", async () => {
  const { frames, observations } = await prepare("gym");
  const report = structuredClone(examples.gym[0]);
  observations[1].features.push({ id: "watch_visible", confidence: 0.95 });
  report.references.find(ref => ref.detail === "Wristwatch")!.photo = 2;
  report.credibilityLine = report.credibilityLine.replace("Photo 3", "Photo 2");
  const story = storyFromReply({ observations, report }, answers, frames);
  assert.throws(() => checkSources("gym", story), /Unsupported drawing detail on photo 2/);
});

test("all nine examples use distinct writing at matching scores and across levels", () => {
  const seen = new Set<string>();
  for (const set of sets) {
    assert.equal(examples[set].length, triples.length);
    for (const report of examples[set]) {
      const { role, excuse, scene } = report.partners.male!;
      for (const text of [
        report.scoreLine, report.caughtLine, report.credibilityLine, report.type.customLine, role.customLine,
        excuse.firstPersonText, excuse.reactionLine, scene.venue, scene.alibi, scene.line,
      ]) {
        assert.ok(text);
        const key = keyOf(text);
        assert.ok(!seen.has(key), "Reused example copy in " + set);
        seen.add(key);
      }
    }
  }
});
