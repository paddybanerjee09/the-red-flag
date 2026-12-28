import type { ResponseCreateParamsNonStreaming } from "openai/resources/responses/responses";
import { storyCatalog } from "../../app/story.ts";
import { outputLimit } from "./budget.ts";
import { featureNames } from "./calibration.ts";
import { isPoint, type FrameSummary, type Point, type QuizSummary } from "./context.ts";
import { compactInstructions, lunaReportInstructions } from "./luna-prompt.ts";
import { compactEffort, compactSchema, expandCompact } from "./compact.ts";
import { ReportFailure } from "./report-failure.ts";
import { replySchema, validateReply } from "./reply.ts";

export const generationTimeoutMs = 30_000;

type Content = { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" };

const percent = (value: number) => Math.round(value * 10_000) / 100;
function requestBody(quiz: QuizSummary, frames: FrameSummary[], images: Buffer[], points: (Point | null)[], compact: boolean) {
  const content: Content[] = [];
  function context(data: unknown) {
    content.push({ type: "input_text", text: JSON.stringify(data) });
  }
  context({
    questionnaire: {
      name: quiz.name, age: quiz.age, gender: quiz.gender, attraction: quiz.attraction, relationship: quiz.relationship,
    },
    photoCount: frames.length,
    catalog: storyCatalog(quiz.attraction),
    featureNames,
  });
  frames.forEach(({ framing, brightness, faces }, index) => {
    const point = points[index];
    if (point === null ? faces !== 1 : !isPoint(point)) throw new Error("Invalid subject selection");
    const subjectPoint = point && { xPercent: percent(point.x), yPercent: percent(point.y) };
    context({ photo: index + 1, framing, brightness, ...(subjectPoint ? { subjectPoint } : {}) });
    content.push({ type: "input_image", detail: "auto", image_url: "data:image/png;base64," + images[index].toString("base64") });
  });
  return {
    model: "gpt-6-luna", store: false, tools: [], tool_choice: "none",
    reasoning: { effort: compact ? compactEffort : "low" }, max_output_tokens: outputLimit,
    instructions: compact ? compactInstructions(quiz.attraction) : lunaReportInstructions(quiz.attraction),
    input: [{ role: "user", content }],
    text: { format: {
      type: "json_schema", name: "cheater_wrapped", strict: true,
      schema: compact ? compactSchema(quiz, frames.length) : replySchema(quiz, frames.length),
    } },
  } satisfies ResponseCreateParamsNonStreaming;
}

// Shared request contract for isolated tests and the private launcher. The deployed route has no transport.
export type MockTransport = (body: ReturnType<typeof requestBody>, signal: AbortSignal) => Promise<unknown>;

function record(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === "object" && !Array.isArray(input);
}

function readCompletion(value: unknown) {
  if (record(value) && value.status === "incomplete") throw new ReportFailure("report-incomplete");
  if (!record(value) || value.status !== "completed" || value.error != null || value.incomplete_details != null
    || !Array.isArray(value.output)) throw new Error("Incomplete response");
  let text: string | undefined;
  for (const item of value.output) {
    if (!record(item)) throw new Error("Invalid response");
    if (item.type === "reasoning") continue;
    if (item.type !== "message" || item.role !== "assistant" || item.status !== "completed" || text !== undefined
      || !Array.isArray(item.content) || !item.content.length) throw new Error("Unexpected output");
    const parts = item.content.map((part: unknown) => {
      if (record(part) && part.type === "refusal") throw new ReportFailure("report-refused");
      if (!record(part) || part.type !== "output_text" || typeof part.text !== "string") throw new Error("Missing report");
      return part.text;
    });
    if (item.phase === "commentary") continue;
    if (item.phase != null && item.phase !== "final_answer") throw new Error("Unexpected phase");
    text = parts.join("");
  }
  if (!text) throw new Error("Missing report");
  return JSON.parse(text) as unknown;
}

export async function generateReport(
  transport: MockTransport, quiz: QuizSummary, frames: FrameSummary[], images: Buffer[], parent: AbortSignal,
  points: (Point | null)[] = frames.map(() => null), timeoutMs = generationTimeoutMs,
  format: "rehearsal" | "compact" = "rehearsal",
) {
  if (!frames.length || frames.length !== images.length || frames.length !== points.length) throw new Error("Missing photo");
  const signal = AbortSignal.any([parent, AbortSignal.timeout(timeoutMs)]);
  signal.throwIfAborted();
  const body = requestBody(quiz, frames, images, points, format === "compact");
  const cancelled = Promise.withResolvers<never>();
  const onAbort = () => cancelled.reject(new Error("Generation stopped"));
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    const value = await Promise.race([transport(body, signal), cancelled.promise]);
    signal.throwIfAborted();
    const result = readCompletion(value);
    return format === "compact" ? expandCompact(result, quiz, frames) : validateReply(result, quiz, frames);
  } finally {
    signal.removeEventListener("abort", onAbort);
    body.input[0].content.length = 0;
  }
}
