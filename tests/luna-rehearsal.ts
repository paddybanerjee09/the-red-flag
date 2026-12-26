import assert from "node:assert/strict";
import sharp from "sharp";
import { type Story } from "../app/story.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { examples } from "./luna-examples.ts";
import { answers, checkSources, prepare, submit, type PhotoSet, type Reply } from "./luna-harness.ts";

// The case plan is private to the rehearsal. Only the fake responder gets the fixture.
type Plan = { title: string; set: PhotoSet; level: number; watch?: 3 | 4 };
export const cases: readonly Plan[] = [
  { title: "Close-up", set: "close-up", level: 2 },
  { title: "Gym selfies", set: "gym", level: 0, watch: 3 },
  { title: "Bedroom", set: "bedroom", level: 1 },
  { title: "Watch moved", set: "gym", level: 0, watch: 4 },
];

export function exampleFor(plan: Plan) {
  const report = structuredClone(examples[plan.set][plan.level]);
  if (plan.watch === 4) {
    const male = report.partners.male!;
    report.credibilityLine = report.credibilityLine.replace("Photo 3", "Photo 4");
    male.excuse.reactionLine = male.excuse.reactionLine.replace("Photo 3", "Photo 4");
    for (const ref of [...report.references, ...male.references]) {
      if (ref.detail === "Wristwatch") ref.photo = 4;
    }
  }
  return report;
}

export type CaseResult = {
  story: Story;
  requestBytes: number;
  responseBytes: number;
  images: { url: string; framing: string; brightness: string }[];
  watch: 3 | 4 | null;
};

export const checks = [
  "Prepare synthetic photos", "Check the SDK request and ordered images",
  "Validate the server reply", "Check playback and replay", "Match citations to drawings",
] as const;
export type Rehearsal = { completed: CaseResult[]; failed?: typeof checks[number] };

// Inspect the actual watch dial in the normalized drawings. The location shifts
// with the arm in each drawing. This is a fixture check, never a user-photo detector.
async function checkDial(images: string[], position: 3 | 4) {
  assert.equal(images.length, 5);
  for (const [i, image] of images.entries()) {
    const png = Buffer.from(image.split(",")[1], "base64");
    const pixel = await sharp(png).extract({ left: 270 + (i - 2) * 5, top: 244, width: 1, height: 1 }).raw().toBuffer();
    assert.equal(pixel.toString("hex") === "f6ec9b", i + 1 === position);
  }
}

function watchReference(story: Story, expected: 3 | 4) {
  const lines = [story.credibilityLine, story.excuse.reactionLine];
  const rows = [story.sources.credibility?.line, story.sources.excuse?.line];
  let cited = false;
  for (const [i, line] of lines.entries()) {
    const mentions = /\b(?:wristwatch|watch|wrist)\b/i.test(line);
    const references = rows[i]?.filter(source => source.details.includes("Wristwatch")) ?? [];
    assert.equal(references.length, mentions ? 1 : 0);
    if (!mentions) continue;
    assert.equal(references[0].photo, expected);
    for (const match of line.matchAll(/\bphoto\s+(\d+)\b/gi)) assert.equal(Number(match[1]), expected);
    cited = true;
  }
  return cited ? expected : null;
}

// A test can substitute a bad fixture, never a network transport. Retain only
// completed cases and a fixed check name if anything fails. No automatic retries.
export async function rehearse(
  fixture: (index: number, reply: Reply) => Reply = (_, reply) => reply,
): Promise<Rehearsal> {
  const completed: CaseResult[] = [];
  for (const [index, plan] of cases.entries()) {
    let check: typeof checks[number] = checks[0];
    try {
      const input = await prepare(plan.set, plan.watch);
      const reply = fixture(index, { observations: input.observations, report: exampleFor(plan) });
      check = checks[1];
      const { result, calls, screened, responseBytes } = await submit(input, reply);
      check = checks[2];
      assert.equal(result.status, 200);
      const received = await result.json();
      assert.deepEqual(received, reply);
      check = checks[3];
      const story = storyFromReply(received, answers, input.frames);
      assert.deepEqual(storyFromReply(structuredClone(received), answers, input.frames), story);
      for (const key of ["score", "caught", "credibility", "scoreLine", "caughtLine", "credibilityLine"] as const) {
        assert.equal(story[key], reply.report[key]);
      }
      check = checks[4];
      let watch: CaseResult["watch"] = null;
      if (plan.watch) {
        await checkDial(screened, plan.watch);
        for (const row of reply.observations) {
          if (row.features.some(f => f.id === "watch_visible" && f.confidence >= 0.8)) {
            assert.equal(row.photo, plan.watch);
          }
        }
        watch = watchReference(story, plan.watch);
      }
      checkSources(plan.set, story, watch);
      completed.push({
        story, watch, requestBytes: Buffer.byteLength(calls[0]), responseBytes,
        images: input.frames.map(({ framing, brightness }, i) => ({
          url: screened[i], framing, brightness,
        })),
      });
    } catch {
      return { completed, failed: check };
    }
  }
  return { completed };
}

export function comparison({ completed }: Rehearsal) {
  if (completed.length < cases.length) return "Not completed";
  if (completed[1].watch === null || completed[3].watch === null) return "Inconclusive";
  return "Photo 3 → Photo 4";
}
