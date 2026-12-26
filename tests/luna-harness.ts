import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { storyCatalog, type Story, type StoryPicks } from "../app/story.ts";
import { makeBatch } from "../lib/photo/batch.ts";
import { featureNames } from "../lib/photo/calibration.ts";
import type { FrameSummary } from "../lib/photo/context.ts";
import { createOfflineLunaAdapter } from "../lib/photo/luna-adapter.ts";
import { lunaReportInstructions } from "../lib/photo/luna-prompt.ts";
import { replySchema } from "../lib/photo/reply.ts";
import { drawPhotos, faceBox } from "./luna-drawings.ts";
import { quiz } from "./luna-fixtures.ts";
import { allow, complete, setup } from "./mock-photo.ts";

export const answers = { ...quiz, attraction: "Male" };
export const sets = ["close-up", "gym", "bedroom"] as const;
export type PhotoSet = typeof sets[number];

// Hand-checked against the drawings, independent of the mock observations.
// The application can check consistency, but a reply can invent both a detail and its citation.
const gymDetails = ["Towel hanging over the edge of the bench"];
export function checkSources(set: PhotoSet, story: Story, watch: 3 | 4 | null = 3) {
  const expectedSources = {
    "close-up": [["Tight crop", "High brightness"]],
    gym: [1, 2, 3, 4, 5].map(photo => photo === watch ? [...gymDetails, "Wristwatch"] : gymDetails),
    bedroom: [["Phone partly under book"]],
  };
  const seen = expectedSources[set].map(() => new Set<string>());
  for (const card of ["score", "caught", "credibility", "type", "partner", "excuse", "spot"] as const) {
    const rows = story.sources[card];
    if (!rows && set === "gym" && watch === null && card === "credibility") continue;
    assert.ok(rows, "Missing citations for " + card);
    const sources = [...rows.title, ...rows.line, ...(rows.alibi ?? [])];
    assert.ok(sources.length);
    for (const { photo, details } of sources) {
      for (const detail of details) {
        assert.ok(expectedSources[set][photo - 1]?.includes(detail), "Unsupported drawing detail on photo " + photo);
        seen[photo - 1].add(detail);
      }
    }
  }
  assert.deepEqual(seen, expectedSources[set].map(labels => new Set(labels)));
  if (set === "gym") {
    // One recurring motif, shown in order on all five supporting photos.
    assert.deepEqual(story.sources.score?.line, [1, 2, 3, 4, 5].map(photo => ({ photo, details: gymDetails })));
  }
}

function observation(set: PhotoSet, photo: number, watch: 3 | 4) {
  const ids = set === "close-up" ? ["tight_crop"] : set === "bedroom" ? ["book_visible", "phone_visible"]
    : ["gym_setting", "mirror_selfie", "phone_visible", "towel_visible", "bench_visible"];
  if (set === "gym" && photo === watch) ids.push("watch_visible");
  const arrangements = set === "close-up" ? [] : set === "gym"
    ? [{ item: "towel_visible", relation: "hanging over the edge of", anchor: "bench_visible", confidence: 0.94 }]
    : [{ item: "phone_visible", relation: "partly under", anchor: "book_visible", confidence: 0.8 }];
  return {
    photo, imageQuality: "adequate", features: ids.map(id => ({ id, confidence: 0.95 })),
    customObjects: [], arrangements,
  };
}

export async function prepare(set: PhotoSet, watch: 3 | 4 = 3) {
  const files = await drawPhotos(set, watch);
  const frames = files.map((): FrameSummary => ({
    photoId: randomUUID(), faces: 1,
    framing: set === "bedroom" ? "landscape" : "portrait", brightness: set === "close-up" ? "high" : "medium",
  }));
  const region = faceBox(set);
  const batch = await makeBatch(answers, frames.map(frame => ({ frame, region })), files);
  const observations = frames.map((_, i) => observation(set, i + 1, watch));
  return { batch, frames, region, observations };
}

export type Batch = Awaited<ReturnType<typeof prepare>>;
export type Reply = { observations: Batch["observations"]; report: StoryPicks };

export async function submit(input: Batch, reply: Reply) {
  const calls: string[] = [];
  const screened: string[] = [];
  let responseBytes = 0;
  const client = setup({
    ...createOfflineLunaAdapter(async ({ body }) => {
      calls.push(body);
      const response = Response.json({ ...complete(reply), model: "gpt-6-luna",
        usage: { input_tokens: 8000, output_tokens: 2000, total_tokens: 10000 } });
      responseBytes = (await response.clone().arrayBuffer()).byteLength;
      return response;
    }),
    screen: async check => {
      if (check.kind === "general") screened.push("data:image/png;base64," + check.bytes.toString("base64"));
      return allow(check);
    },
    detectFaces: async () => [input.region],
  });
  const result = await client.post(input.batch, await client.permit(input.batch));
  assert.equal(calls.length, 1);
  // Compare the complete wire request to an allowlist. No expected observations,
  // citations, fixture scores, reviewer notes or internal selection IDs belong here.
  const text = (value: unknown) => ({ type: "input_text", text: JSON.stringify(value) });
  assert.equal(new Set(screened).size, input.frames.length);
  const content = [
    text({ questionnaire: answers, photoCount: input.frames.length, catalog: storyCatalog(answers.attraction), featureNames }),
    ...input.frames.flatMap(({ framing, brightness }, i) => [
      text({ photo: i + 1, framing, brightness }),
      { type: "input_image", image_url: screened[i], detail: "auto" },
    ]),
  ];
  const request = JSON.parse(calls[0]);
  assert.deepEqual(request, {
    model: "gpt-6-luna", store: false, tools: [], tool_choice: "none",
    reasoning: { effort: "low" }, max_output_tokens: 8192,
    instructions: lunaReportInstructions(answers.attraction), input: [{ role: "user", content }],
    text: { format: {
      type: "json_schema", name: "cheater_wrapped", strict: true, schema: replySchema(answers, input.frames.length),
    } },
  });
  return { result, calls, screened, responseBytes };
}
