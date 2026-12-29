// Optional only. The caller closes Chrome after reviewing the hash-checked
// public sample, then drives the service directly in Node with no HTTP upload.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { makeBatch } from "../lib/photo/batch.ts";
import { createOfflineLunaAdapter } from "../lib/photo/luna-adapter.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { detectBatch } from "./face-recheck.mjs";
import { picks, quiz } from "./luna-fixtures.ts";
import { allow, complete, setup } from "./mock-photo.ts";

const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const answers = { ...quiz, attraction: "Male" };

// A minimal framing-only fixture tests both parsers without asserting that a
// prop in an unrelated test scene was present in this sample.
export function framingFixture(frames) {
  const observations = frames.map(({ framing }, i) => ({
    photo: i + 1, detail: framing[0].toUpperCase() + framing.slice(1) + " framing",
  }));
  const line = text => ({ text, photos: [1] });
  return { observations, report: {
    ...picks,
    scoreLine: line("{Name} commissioned a frame to keep a secret."),
    giveaway: line("The edge of the photo has asked for a second opinion."),
    caughtLine: line("The uncropped copy was forwarded to the group."),
    credibilityLine: line("The crop has a much tighter story than its owner."),
    type: { title: "The Photo Editor", line: line("Every version of the story gets a little narrower.") },
    partners: { male: {
      excuse: line("I was helping him frame the portrait."), readTime: "22:10",
      reaction: line("The picture has declined to comment."),
      alibi: line("Picking up a print usually takes an hour."),
      clue: line("Someone ordered a second copy."),
      secondClue: line("He has access to the negatives."),
      partner: { title: "The Retoucher", line: line("He left the date in by mistake.") },
    } },
  } };
}

async function exercise({ name, photos }, block) {
  const files = photos.map(({ buffer, mimeType }) => new File([buffer], "test", { type: mimeType }));
  const selections = photos.map(({ browser, selected }) => {
    const target = browser.faces[selected];
    assert.ok(target.region.width * browser.width >= 96);
    const frame = {
      photoId: randomUUID(), faces: browser.faces.length,
      framing: browser.framing, brightness: browser.brightness,
    };
    return { frame, region: target.region };
  });
  const frames = selections.map(({ frame }) => frame);
  const batch = await makeBatch(answers, selections, files);
  const checked = [];
  let launches = 0, requests = 0, elapsed = 0;
  const client = setup({
    screen: async entry => {
      if (entry.kind === "general") {
        checked.push(entry.digest);
        if (block && entry.photo === files.length) return { ...allow(entry), verdict: "block" };
      }
      return allow(entry);
    },
    detectFaces: async () => { throw Error("Unexpected fixture detector"); },
    detectBatch: async (images, signal) => {
      launches++;
      assert.equal(checked.length, files.length);
      assert.ok(images.every((png, i) => digest(png) === checked[i]));
      const started = performance.now();
      try {
        return await detectBatch(process.env.FACE_RECHECK_PYTHON, images, signal);
      } catch (error) {
        const timedOut = signal.aborted || error.code === "FACE_TIMEOUT";
        console.error(name, timedOut ? "| face deadline reached" : "| face process failed");
        throw error;
      } finally {
        elapsed = performance.now() - started;
      }
    },
    ...createOfflineLunaAdapter(async ({ body }) => {
      requests++;
      const input = JSON.parse(body);
      const content = input.input[0].content;
      if (requests === 2) {
        assert.equal(input.text.format.name, "wrapped_review");
        assert.equal(content.length, 1);
        assert.deepEqual(JSON.parse(content[0].text).draft, framingFixture(frames));
        return Response.json({ ...complete({ edits: [] }), model: "gpt-6-luna",
          usage: { input_tokens: 4000, output_tokens: 500, total_tokens: 4500 } });
      }
      assert.equal(requests, 1);
      assert.equal(content.length, 1 + 2 * files.length);
      for (const [i, frame] of frames.entries()) {
        const cue = JSON.parse(content[1 + 2 * i].text);
        const box = selections[i].region;
        const subjectPoint = frame.faces > 1 ? {
          xPercent: Math.round((box.x + box.width / 2) * 10000) / 100,
          yPercent: Math.round((box.y + box.height / 2) * 10000) / 100,
        } : undefined;
        assert.deepEqual(cue, { photo: i + 1, framing: frame.framing, brightness: frame.brightness,
          ...(subjectPoint && { subjectPoint }) });
        const url = content[2 + 2 * i].image_url;
        assert.ok(url.startsWith("data:image/png;base64,"));
        assert.ok(digest(Buffer.from(url.split(",")[1], "base64")) === checked[i]);
      }
      return Response.json({ ...complete(framingFixture(frames)), model: "gpt-6-luna",
        usage: { input_tokens: 8000, output_tokens: 2000, total_tokens: 10000 } });
    }),
  });
  const result = await client.post(batch, await client.permit(batch));
  assert.equal(checked.length, files.length);
  assert.equal(launches, block ? 0 : 1);
  if (!block && !requests) console.error(name, "| batch withheld", result.status, Math.round(elapsed) + "ms");
  assert.equal(requests, block ? 0 : 2);
  if (block) {
    assert.equal(result.status, 422);
    console.log(name, "| final screen denied, no Python bytes or SDK requests");
    return;
  }
  assert.equal(result.status, 200);
  const story = storyFromReply(await result.json(), answers, frames);
  assert.equal(story.score, picks.score);
  assert.deepEqual(story.excuse.photos, [1]);
  console.log(name, "| face service", Math.round(elapsed) + "ms | one Python batch, two simulated SDK calls, playback parsed");
}

export async function verifyFaceService(batches) {
  const fetch = globalThis.fetch;
  let attempted = false;
  globalThis.fetch = async () => { attempted = true; throw Error("External request disabled"); };
  try {
    const find = name => batches.find(batch => batch.name === name);
    await exercise(find("five"), true);
    for (const name of ["one", "group", "five"]) await exercise(find(name), false);
    assert.equal(attempted, false);
  } finally {
    globalThis.fetch = fetch;
  }
}
