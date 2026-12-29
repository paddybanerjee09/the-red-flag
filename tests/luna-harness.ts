import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { type Story, type StoryPicks } from "../app/story.ts";
import { outputLimit } from "../lib/photo/budget.ts";
import { makeBatch } from "../lib/photo/batch.ts";
import { editable } from "../lib/photo/references.ts";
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

export function checkSources(set: PhotoSet, story: Story, watch: 3 | 4 | null = 3) {
  const expected = set === "gym" ? "Towel hanging over the edge of the bench" :
    set === "close-up" ? "Tight crop in bright light" : "Phone partly under a book";
  for (const { photo, detail } of story.observations) {
    assert.equal(detail, set === "gym" && photo === watch ? expected + ", wristwatch" : expected);
  }
  if (story.branch === "low") {
    for (const line of editable(story).lines.values()) assert.ok(line.photos.every(n => !!story.observations[n - 1]));
  }
}

function observation(set: PhotoSet, photo: number, watch: 3 | 4) {
  const detail = set === "gym" ? "Towel hanging over the edge of the bench" + (photo === watch ? ", wristwatch" : "")
    : set === "close-up" ? "Tight crop in bright light" : "Phone partly under a book";
  return { photo, detail };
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
      const response = Response.json({ ...complete(calls.length === 1 ? reply : { edits: [] }), model: "gpt-6-luna",
        usage: { input_tokens: 8000, output_tokens: 2000, total_tokens: 10000 } });
      responseBytes += (await response.clone().arrayBuffer()).byteLength;
      return response;
    }),
    screen: async check => {
      if (check.kind === "general") screened.push("data:image/png;base64," + check.bytes.toString("base64"));
      return allow(check);
    },
    detectFaces: async () => [input.region],
  });
  const result = await client.post(input.batch, await client.permit(input.batch));
  assert.equal(calls.length, result.ok ? 2 : 1);
  // Compare the complete wire request to an allowlist. No expected observations,
  // citations, fixture scores, reviewer notes or internal selection IDs belong here.
  const text = (value: unknown) => ({ type: "input_text", text: JSON.stringify(value) });
  assert.equal(new Set(screened).size, input.frames.length);
  const content = [
    text({ questionnaire: answers, photoCount: input.frames.length }),
    ...input.frames.flatMap(({ framing, brightness }, i) => [
      text({ photo: i + 1, framing, brightness }),
      { type: "input_image", image_url: screened[i], detail: "auto" },
    ]),
  ];
  const request = JSON.parse(calls[0]);
  assert.deepEqual(request, {
    model: "gpt-6-luna", store: false, tools: [], tool_choice: "none",
    reasoning: { effort: "xhigh" }, max_output_tokens: outputLimit,
    instructions: lunaReportInstructions(answers.attraction), input: [{ role: "user", content }],
    text: { format: {
      type: "json_schema", name: "cheater_wrapped", strict: true, schema: replySchema(answers, input.frames.length),
    } },
  });
  return { result, calls, screened, responseBytes };
}
