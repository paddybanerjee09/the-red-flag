import assert from "node:assert/strict";
import test from "node:test";
import { storyFromReply } from "../lib/photo/reply.ts";
import { example } from "./luna-examples.ts";
import { answers, checkSources, prepare, sets, submit } from "./luna-harness.ts";

for (const set of sets) {
  test("three synthetic scores share one exact blinded writer input for " + set, async t => {
    const network = t.mock.method(globalThis, "fetch", async () => { throw Error("Network disabled"); });
    const input = await prepare(set);
    const requests = new Set<string>();
    for (const [index, score] of [12, 53, 94].entries()) {
      const report = example(set, index);
      const reply = { observations: input.observations, report };
      const { result, calls } = await submit(input, reply);
      assert.equal(result.status, 200);
      const received = await result.json();
      assert.deepEqual(received, reply);
      const story = storyFromReply(received, answers, input.frames);
      assert.equal(story.score, score);
      assert.equal(story.branch, index === 0 ? "low" : "high");
      if (story.branch === "high" && report.branch === "high") {
        assert.deepEqual(story.partner, report.partners.male!.partner);
        assert.deepEqual(story.excuse, report.partners.male!.excuse);
      }
      checkSources(set, story);
      requests.add(calls[0]);
      assert.equal(calls.length, 2);
      assert.ok(!calls[1].includes("input_image"));
    }
    assert.equal(requests.size, 1);
    assert.equal(network.mock.callCount(), 0);
  });
}
