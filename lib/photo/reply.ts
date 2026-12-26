import { makeStory, parsePicks, storySchema } from "../../app/story.ts";
import { hasFields, type FrameSummary, type QuizSummary } from "./context.ts";
import { observationSchema, parseObservations } from "./observations.ts";

export function replySchema(quiz: QuizSummary, count: number) {
  return {
    type: "object", additionalProperties: false, required: ["observations", "report"],
    properties: {
      observations: { type: "array", minItems: count, maxItems: count, items: observationSchema },
      report: storySchema(quiz.attraction),
    },
  };
}

function checkedReply(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  if (!hasFields(value, ["observations", "report"])) throw new Error("Invalid Luna reply");
  const photos = parseObservations(value.observations, frames, quiz.name);
  return { photos, observations: value.observations, report: value.report };
}

// The server releases only a fully checked reply. No provider envelope, reasoning or raw image bytes.
export function validateReply(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  const { photos, observations, report } = checkedReply(value, quiz, frames);
  return { observations, report: parsePicks(report, photos, quiz.attraction, quiz.name) };
}

// Rebuild evidence in the browser with the original local frame order before resolving the story.
export function storyFromReply(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  const { photos, report } = checkedReply(value, quiz, frames);
  return makeStory(report, quiz.gender, quiz.attraction, photos, quiz.name);
}
