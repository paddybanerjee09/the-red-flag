import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { comparison, rehearse, type CaseResult } from "./luna-rehearsal.ts";
import { renderReview } from "./luna-review.ts";

const offline = async () => { throw new Error("Unexpected network access"); };

async function pixels(photo: CaseResult["images"][number]) {
  const png = Buffer.from(photo.url.split(",")[1], "base64");
  return sharp(png).raw().toBuffer({ resolveWithObject: true });
}

test("four offline cases preserve the gym story and change only the dial area and its references", async t => {
  const network = t.mock.method(globalThis, "fetch", offline);
  const order: number[] = [];
  const run = await rehearse((i, reply) => { order.push(i); return reply; });
  assert.equal(network.mock.callCount(), 0);
  assert.deepEqual(order, [0, 1, 2, 3]);
  assert.equal(run.failed, undefined);
  assert.deepEqual(run.completed.map(r => [r.images.length, r.story.score, r.watch]),
    [[1, 94, null], [5, 12, 3], [1, 53, null], [5, 12, 4]]);
  assert.equal(comparison(run), "Photo 3 → Photo 4");
  const first = run.completed[1];
  const second = run.completed[3];
  for (const [i, photo] of first.images.entries()) {
    const after = second.images[i];
    if (i !== 2 && i !== 3) {
      assert.equal(photo.url, after.url);
      continue;
    }
    const { data: a, info } = await pixels(photo);
    const { data: b } = await pixels(after);
    assert.equal(a.length, b.length);
    let changed = 0;
    for (let j = 0; j < a.length; j++) {
      if (a[j] === b[j]) continue;
      changed++;
      const p = Math.floor(j / info.channels);
      const x = p % info.width;
      const y = Math.floor(p / info.width);
      assert.ok(x >= 244 && x <= 314 && y >= 228 && y <= 272, "Unrelated change outside the watch");
    }
    assert.ok(changed > 0);
  }
  const expected = structuredClone(first.story);
  expected.credibilityLine = expected.credibilityLine.replace("Photo 3", "Photo 4");
  expected.excuse.reactionLine = expected.excuse.reactionLine.replace("Photo 3", "Photo 4");
  expected.sources.credibility!.line[0].photo = 4;
  expected.sources.excuse!.line[0].photo = 4;
  assert.deepEqual(second.story, expected);

  const html = renderReview(run);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /4\/4/);
  assert.doesNotMatch(html, /offline-placeholder|photoId|OPENAI_|x-photo-|input_image|https?:\/\//i);
  assert.ok(html.includes(first.requestBytes.toLocaleString("en-US") + " B"));
  run.completed[0].story.scoreLine = "</p><script>injection()</script>";
  assert.match(renderReview(run), /&lt;script&gt;injection\(\)&lt;\/script&gt;/);
});

test("stop at the first inconsistent watch claim and publish only safe completed results", async t => {
  const network = t.mock.method(globalThis, "fetch", offline);
  const started: number[] = [];
  const run = await rehearse((i, reply) => {
    started.push(i);
    if (i === 1) reply.report.credibilityLine = "Private fixture marker. The watch is in Photo 4.";
    return reply;
  });
  assert.deepEqual(started, [0, 1]);
  assert.equal(run.failed, "Validate the server reply");
  assert.equal(run.completed.length, 1);
  const html = renderReview(run);
  assert.equal((html.match(/<section data-panel/g) ?? []).length, 1);
  assert.match(html, /Stopped at case 02/);
  assert.match(html, /Validate the server reply/);
  assert.equal((html.match(/>Not run</g) ?? []).length, 2);
  assert.doesNotMatch(html, /Private fixture marker|AssertionError|The Seat Saver|ERR_ASSERTION/);
  assert.equal(network.mock.callCount(), 0);
});

test("a malformed first response withholds every report and never exposes diagnostics", async t => {
  const network = t.mock.method(globalThis, "fetch", offline);
  const run = await rehearse((_, reply) => {
    reply.report.score = -1;
    return reply;
  });
  assert.equal(run.failed, "Validate the server reply");
  assert.equal(run.completed.length, 0);
  const html = renderReview(run);
  assert.equal((html.match(/>Not run</g) ?? []).length, 3);
  assert.doesNotMatch(html, /<section data-panel|<form|portrait franchise|Invalid Wrapped/);
  assert.equal(network.mock.callCount(), 0);
});

test("an uncited and unmentioned watch leaves the comparison inconclusive without inventing a failure", async t => {
  const network = t.mock.method(globalThis, "fetch", offline);
  const run = await rehearse((i, reply) => {
    if (i === 1 || i === 3) {
      const report = reply.report;
      report.credibilityLine = "A reservation usually requires somebody to turn up.";
      report.references = report.references.filter(r => r.detail !== "Wristwatch");
      const male = report.partners.male!;
      male.excuse.reactionLine = "The wait has entered its second billing period.";
      male.references = male.references.filter(r => r.detail !== "Wristwatch");
      reply.observations = reply.observations.map(o => ({
        ...o, features: o.features.filter(f => f.id !== "watch_visible"),
      }));
    }
    return reply;
  });
  assert.equal(run.failed, undefined);
  assert.equal(run.completed.length, 4);
  assert.equal(comparison(run), "Inconclusive");
  assert.match(renderReview(run), /Watch comparison <strong>Inconclusive/);
  assert.equal(network.mock.callCount(), 0);
});
