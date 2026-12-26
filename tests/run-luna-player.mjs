import assert from "node:assert/strict";
import { lstat, readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { storyFromReply } from "../lib/photo/reply.ts";
import { answers, prepare, submit } from "./luna-harness.ts";
import { writeReview } from "./luna-output.ts";
import { checkWatch } from "./luna-watch.ts";
import { cases, rehearse } from "./luna-rehearsal.ts";
import { playerPage } from "./luna-player-build.mjs";

// Only the four approved, in-memory synthetic sets can be played. There is no
// option to supply photos, a profile, a URL, a key or a replacement model.
globalThis.fetch = async () => { throw new Error("Network disabled in the local player"); };
const [, , destination, source, ...ids] = process.argv;
if (!destination || (source && (!ids.length || ids.some(id => !/^[1-4]$/.test(id)) || new Set(ids).size !== ids.length))) {
  throw new Error("Provide a private output directory, optionally followed by a packet directory and case numbers 1 to 4");
}

async function read(dir, name, max) {
  const file = join(dir, name);
  const info = await lstat(file);
  if (!info.isFile() || info.size > max || await realpath(file) !== file) throw new Error("Unexpected file");
  return readFile(file);
}

async function fromAgent(id) {
  const plan = cases[Number(id) - 1];
  const dir = join(await realpath(source), id);
  const reply = JSON.parse((await read(dir, "reply.json", 1024 * 1024)).toString("utf8"));
  const batch = await prepare(plan.set, plan.watch);
  const { result, screened, calls } = await submit(batch, reply);
  assert.equal(result.status, 200);
  const cited = checkWatch(plan, reply);
  if (plan.set === "gym") console.log("Case", id, cited ? "watch citation verified" : "watch comparison inconclusive");
  const request = JSON.parse(calls[0]);
  assert.equal((await read(dir, "instructions.txt", 65536)).toString("utf8"), request.instructions);
  assert.deepEqual(JSON.parse((await read(dir, "schema.json", 131072)).toString("utf8")), request.text.format.schema);
  const content = [];
  let n = 0;
  for (const entry of request.input[0].content) {
    if (entry.type === "input_text") {
      content.push(JSON.parse(entry.text));
    } else {
      const photoFile = "frame-" + (++n) + ".png";
      const frame = await read(dir, photoFile, 1024 * 1024);
      assert.equal("data:image/png;base64," + frame.toString("base64"), entry.image_url);
      content.push({ photoFile, detail: entry.detail });
    }
  }
  assert.deepEqual(JSON.parse((await read(dir, "context.json", 131072)).toString("utf8")), content);
  const story = storyFromReply(await result.json(), answers, batch.frames);
  return { title: plan.title, author: "Luna", edition: Number(id), story, photos: screened };
}

const examples = [];
if (source) {
  for (const id of ids) {
    try {
      examples.push(await fromAgent(id));
    } catch {
      // Avoid serializing parser errors, image bytes or the model output.
      throw new Error("Case " + id + " did not pass the input and report checks");
    }
  }
} else {
  const run = await rehearse();
  if (run.failed || run.completed.length !== cases.length) throw new Error("Incomplete offline rehearsal");
  examples.push(...run.completed.map(({ images, story }, index) => ({
    title: cases[index].title, author: "Test fixture", edition: index + 1,
    story, photos: images.map(image => image.url),
  })));
}

const profile = { name: answers.name, age: String(answers.age), gender: answers.gender,
  into: answers.attraction, relationship: answers.relationship };
const html = await playerPage({ profile, examples });
console.log(await writeReview(html, destination));
