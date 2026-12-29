import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test from "node:test";
import sharp from "sharp";
import { generationMetrics, inventory, metrics, plan, sha } from "../evaluation/inventory.mjs";
import { prepare } from "../evaluation/plan.mjs";
import { journal, splitDigest } from "../evaluation/checkpoints.mjs";
import { makeBatch } from "../lib/photo/batch.ts";
import { PersonalBudget } from "../lib/photo/personal-budget.ts";
import { evaluatePrivateBatch } from "../lib/photo/personal.ts";
import { outsideGit } from "./luna-output.ts";
import { complete } from "./mock-photo.ts";
import { fixture } from "./story-fixture.mjs";

async function sandbox(t) {
  let parent;
  try { parent = await outsideGit(tmpdir()); }
  catch {
    // TEMP can live inside a Git-tracked Windows home directory.
    if (process.platform === "win32") parent = await outsideGit("C:/RedFlagReviews").catch(() => null);
  }
  if (!parent) {
    t.skip("Set TEMP or TMPDIR to a private folder outside Git");
    return;
  }
  const root = await mkdtemp(join(parent, "synthetic-evaluation-"));
  t.after(async () => {
    assert.equal(await realpath(root), root);
    assert.equal(dirname(root), parent);
    await rm(root, { recursive: true });
  });
  return root;
}

test("approval includes eligible cases, actual targets and split but ignores ephemeral IDs", () => {
  const item = x => ({ id: "case", expected: "low",
    batch: { manifest: JSON.stringify({ photos: [{ frame: { photoId: randomUUID() }, point: {x,y:0.4} }] }) } });
  const original = splitDigest([item(0.2)], []);
  assert.equal(original, splitDigest([item(0.2)], []));
  assert.notEqual(original, splitDigest([], [item(0.2)]));
  assert.notEqual(original, splitDigest([], []));
  assert.notEqual(original, splitDigest([item(0.3)], []));
});

test("interrupted stages keep settled usage and cannot repeat started ordinals", async t => {
  const dir = await sandbox(t);
  if (!dir) return;
  const id = { split: "fixed", prompt: "fixed" };
  const step = resume => journal(dir, "holdout", id, 3, resume);
  const first = await step(false);
  await first.begin(0);
  const result = { score: 64, status: "accepted" };
  await first.finish(0, result, [{ micros: 25 }]);
  await assert.rejects(step(false));
  await assert.rejects(journal(dir, "holdout", { ...id, prompt: "changed" }, 3, true));
  const resumed = await step(true);
  assert.deepEqual(resumed.rows, [result]);
  assert.deepEqual(resumed.usage, [{micros:25}]);
  await assert.rejects(resumed.begin(0));
  await assert.rejects(resumed.finish(0, result, []));
  await resumed.begin(1);
  await assert.rejects(step(true));
  await resumed.finish(1, { status: "uncertain" }, []);
  assert.equal((await step(true)).rows.length, 2);
});

const drawing = index => sharp(Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="160">' +
  '<rect width="300" height="160" fill="#eee"/><circle cx="' + (25 + index * 9) +
  '" cy="80" r="20" fill="#301"/></svg>',
)).withMetadata().png().toBuffer();

async function group(root, folder, files) {
  const dir = join(root, folder);
  await mkdir(dir, { recursive: true });
  for (const [name, contents] of Object.entries(files)) await writeFile(join(dir, name), contents);
  return dir;
}

test("mixed suffix and parent labels, numeric file order, ambiguous labels and duplicate quarantine", async t => {
  const root = await sandbox(t);
  if (!root) return;
  const images = await Promise.all(Array.from({ length: 16 }, (_, i) => drawing(i)));
  await group(root, "One_hIgH", { "10.PNG": images[0], "2.png": images[1] });
  await group(root, "loW/Two", { "photo.png": images[2] });
  await group(root, "HIGH/Three_HIGH", { "photo.png": images[3] });
  await group(root, "Four_HIGH_reshoot", { "photo.png": images[4] });
  await group(root, "HIGH/Five_low", { "photo.png": images[5] });
  await group(root, "Six_LOW_HIGH", { "photo.png": images[6] });
  await group(root, "Seven", { "photo.png": images[7] });
  await group(root, "Eight_LOW", { "renamed.png": images[7] });
  await group(root, "Nine", {});
  await group(root, "Ten", Object.fromEntries(images.slice(8, 14).map((png, i) => [i + ".png", png])));
  await group(root, "Eleven", { "photo.png": images[14], "review.json": '{"points":[null,null]}' });
  await group(root, "Twelve", { "photo.png": images[15], "review.json": '{"profile":{"age":17}}' });
  const cases = await inventory(root);
  const find = i => cases.find(row => row.photos.some(p => p.digest === sha(images[i])));
  assert.equal(cases.length, 12);
  assert.deepEqual(find(0).photos.map(p => basename(p.path)), ["2.png", "10.PNG"]);
  assert.deepEqual([0, 2, 3, 4].map(i => find(i).expected), ["high", "low", "high", undefined]);
  assert.ok([5, 6].every(i => find(i).issues.has("conflicting labels")));
  assert.equal(cases.filter(row => row.issues.has("duplicate photo")).length, 2);
  assert.equal(cases.filter(row => row.issues.has("empty")).length, 1);
  assert.ok(find(8).issues.has("oversized"));
  assert.ok(find(14).issues.has("invalid markers"));
  assert.ok(find(15).issues.has("invalid review"));
  const { usable, holdout } = plan(cases);
  assert.equal(usable.length, 4);
  assert.equal(holdout.size, 0);
  assert.ok(usable.every(c => c.profile.age >= 18 && c.profile.name === "Avery"));
  await writeFile(join(root, "HIGH", "loose.png"), images[0]);
  await assert.rejects(inventory(root), /Ambiguous class directory/);
});

test("the split keeps people together, adapts to class sizes and leaves unlabelled cases in development", () => {
  const rows = (high, low) => Array.from({ length: high + low + 1 }, (_, i) => ({
    id: sha("case-" + i), expected: i < high ? "high" : i < high + low ? "low" : undefined,
    points: [], issues: new Set(),
  }));
  for (const [high, low, highOut, lowOut] of [[10, 10, 2, 2], [3, 15, 1, 3], [10, 1, 0, 0]]) {
    const cases = rows(high, low);
    const result = plan(cases);
    const untouched = result.usable.filter(c => result.holdout.has(c.id));
    assert.equal(untouched.length, highOut + lowOut);
    assert.equal(untouched.filter(c => c.expected === "high").length, highOut);
    assert.equal(untouched.filter(c => c.expected === "low").length, lowOut);
    assert.deepEqual(plan(cases).holdout, result.holdout);
    cases[0].points = [{ x: 0.2, y: 0.6 }];
    assert.notEqual(plan(cases).jobId, result.jobId);
  }
});

test("matches use 49/50 and separate actual class denominators from missing reports", () => {
  const scored = (expected, scores) => scores.map(score => ({ expected, score, status: "accepted" }));
  const result = metrics([
    ...scored("high", [100, 0, 50, 49]), ...scored("low", [1, 50, 99, 10, 49, 0]),
    { expected: "low", status: "skipped" }, { expected: "high", status: "refused" },
    { expected: "low", status: "invalid" }, { score: 99, status: "accepted" },
  ]);
  assert.deepEqual(result.high, { expected: 5, evaluated: 4, high: 2, low: 2, matches: 2, range: [0, 100], median: 49.5 });
  assert.deepEqual(result.low, { expected: 8, evaluated: 6, high: 2, low: 4, matches: 4, range: [0, 99], median: 29.5 });
  assert.equal(result.balancedAccuracy, (2 / 4 + 4 / 6) / 2);
  assert.deepEqual([result.unlabelled, result.invalid, result.refused, result.skipped], [1, 1, 1, 1]);
  assert.equal(metrics(scored("high", [99])).balancedAccuracy, null);
  assert.equal(metrics([]).low.median, null);
});

test("changing a label cannot change either serialized SDK count or generation", async t => {
  const root = await sandbox(t);
  if (!root) return;
  const network = t.mock.method(globalThis, "fetch", async () => { throw Error("Unexpected network"); });
  const name = "PrivateOriginal.png";
  const marker = { x: 0.25, y: 0.65 };
  const original = await drawing(1);
  const dir = await group(root, "PrivateCase_HIGH", {
    [name]: original, "review.json": JSON.stringify({ points: [marker] }),
  });
  const external = join(root, "markers.json");
  await writeFile(external, JSON.stringify({ [sha(original)]: marker }));
  await assert.rejects(prepare(root, external), /Conflicting marker sources/);
  await writeFile(external, JSON.stringify({ [sha("missing")]: marker }));
  await assert.rejects(prepare(root, external), /Unmatched marker/);

  const [first] = await inventory(root);
  const { jobId } = plan([first]);
  const key = "synthetic-evaluation-only";
  const state = new PersonalBudget(":memory:");
  const previous = process.env.REDFLAG_VERIFIED_GRANT_JSON;
  t.after(() => {
    state.close();
    if (previous === undefined) delete process.env.REDFLAG_VERIFIED_GRANT_JSON;
    else process.env.REDFLAG_VERIFIED_GRANT_JSON = previous;
  });
  process.env.REDFLAG_VERIFIED_GRANT_JSON = JSON.stringify({
    keyHash: sha(key), jobId, grantOnly: true, expires: Date.now() + 3_600_000, cycleCeilingMicros: 200_000,
  });
  async function requests(item) {
    const wires = [];
    const originals = [await readFile(item.photos[0].path)];
    // Substitute only the browser's local review of this synthetic still.
    // Use the actual manifest, normalization, shared private service and SDK.
    const selections = [{
      frame: { photoId: randomUUID(), framing: "landscape", faces: 0, brightness: "high" },
      region: null, point: item.points[0],
    }];
    const batch = await makeBatch(item.profile, selections, [new File(originals, name, { type: "image/png" })]);
    const raw = Buffer.from(await batch.arrayBuffer());
    const draft = fixture(49, 1, item.profile.attraction, item.profile.relationship);
    const response = await evaluatePrivateBatch({
      state, key: () => key, jobId, signal: new AbortController().signal, originals,
      manifest: raw.toString("utf8", 4, 4 + raw.readUInt32BE()),
      async send(url, init) {
        wires.push(init.body);
        if (String(url).endsWith("/input_tokens")) return Response.json({ object: "response.input_tokens", input_tokens: 6000 });
        const value = wires.length === 2 ? draft : { edits: [] };
        return Response.json({ ...complete(value), service_tier: "default", model: "gpt-6-luna",
          usage: { input_tokens: 6000, output_tokens: 900, total_tokens: 6900 } });
      },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), draft);
    assert.equal(wires.length, 4);
    for (const wire of wires) {
      assert.doesNotMatch(wire, /PrivateCase|PrivateOriginal|_HIGH|_LOW/);
      for (const secret of [item.id, jobId, item.photos[0].digest, selections[0].frame.photoId]) {
        assert.ok(!wire.includes(secret));
      }
    }
    const writer = JSON.parse(wires[1]).input[0].content;
    assert.deepEqual(JSON.parse(writer[1].text).subjectPoint, { xPercent: 25, yPercent: 65 });
    const normalized = Buffer.from(writer[2].image_url.split(",")[1], "base64");
    assert.ok((await sharp(original).metadata()).exif);
    assert.equal((await sharp(normalized).metadata()).exif, undefined);
    const editor = JSON.parse(wires[3]).input[0].content;
    assert.equal(editor.length, 1);
    assert.deepEqual(JSON.parse(editor[0].text), { questionnaire: item.profile, photoCount: 1, draft });
    return wires;
  }
  const before = await requests(first);
  await rename(dir, join(root, "PrivateCase_LOW"));
  const [second] = await inventory(root);
  assert.deepEqual([first.expected, second.expected], ["high", "low"]);
  assert.equal(first.id, second.id);
  assert.equal(plan([second]).jobId, jobId);
  assert.deepEqual(await requests(second), before);
  assert.equal(state.inspect().runs, 2);
  assert.equal(network.mock.callCount(), 0);
});

test("generation summaries isolate pass failures without text or guessing missing usage", () => {
  const usage = [
    { stage: "writer", branch: "high" }, { stage: "editor", issue: "duplicate-line", field: "private" },
    { stage: "writer", issue: "report-incomplete", incomplete: {
      reason: "token-limit", textBytes: 211, whitespaceBytes: 190, text: "private",
    } },
    { stage: "writer", issue: "report-incomplete" },
    { stage: "writer", issue: "report-refused" },
    { stage: "writer", branch: "low" }, { stage: "editor", issue: "report-incomplete",
      incomplete: { reason: "filtered", textBytes: 40, whitespaceBytes: 3 } },
  ];
  assert.deepEqual(generationMetrics(usage), {
    writer: { verified: 5, refused: 1, incomplete: 2, rejected: 0,
      tokenLimit: { count: 1, textBytes: 211, whitespaceBytes: 190 } },
    editor: { verified: 2, refused: 0, incomplete: 1, rejected: 1,
      tokenLimit: { count: 0, textBytes: 0, whitespaceBytes: 0 } },
  });
  assert.equal(generationMetrics([]).writer.verified, 0);
});
