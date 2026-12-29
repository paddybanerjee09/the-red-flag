import type { ResponseCreateParamsNonStreaming } from "openai/resources/responses/responses";
import { isDeepStrictEqual } from "node:util";
import { outputLimit } from "./budget.ts";
import { hasFields, isPoint, isQuizSummary, type FrameSummary, type Point, type QuizSummary } from "./context.ts";
import { compactInstructions, editorInstructions } from "./luna-prompt.ts";
import { compactEffort, compactSchema } from "./compact.ts";
import { editorSchema, reviewedReply } from "./editor.ts";
import { ReportFailure } from "./report-failure.ts";
import { revealingClues, WritingError, type Issue } from "./references.ts";
import { decodeWriter, writerDraft } from "./wire.ts";
import type { Draft } from "./reply.ts";

export const generationTimeoutMs = 60_000;
type Content = { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" };
const percent = (value: number) => Math.round(value * 10_000) / 100;
const context = (data: unknown): Content => ({ type: "input_text", text: JSON.stringify(data) });

function envelope(quiz: QuizSummary, count: number, content: Content[], draft?: Draft) {
  return {
    model: "gpt-6-luna", store: false, tools: [], tool_choice: "none",
    reasoning: { effort: compactEffort }, max_output_tokens: outputLimit,
    instructions: draft ? editorInstructions : compactInstructions(quiz.attraction),
    input: [{ role: "user", content }],
    text: { format: {
      type: "json_schema", name: draft ? "wrapped_review" : "cheater_wrapped", strict: true,
      schema: draft ? editorSchema(draft) : compactSchema(quiz, count),
    } },
  } satisfies ResponseCreateParamsNonStreaming;
}

export function writerRequest(quiz: QuizSummary, frames: FrameSummary[], images: Buffer[], points: (Point | null)[]) {
  if (!isQuizSummary(quiz) || !frames.length || frames.length > 5 ||
    frames.length !== images.length || frames.length !== points.length) throw new Error("Invalid photo set");
  const content: Content[] = [context({ questionnaire: quiz, photoCount: frames.length })];
  frames.forEach(({ framing, brightness, faces }, index) => {
    const point = points[index];
    if (point === null ? faces !== 1 : !isPoint(point)) throw new Error("Invalid selection");
    const subjectPoint = point && { xPercent: percent(point.x), yPercent: percent(point.y) };
    content.push(context({ photo: index + 1, framing, brightness, ...(subjectPoint ? { subjectPoint } : {}) }));
    content.push({ type: "input_image", detail: "auto", image_url: "data:image/png;base64," + images[index].toString("base64") });
  });
  return envelope(quiz, frames.length, content);
}

export function editorRequest(questionnaire: QuizSummary, draft: Draft) {
  const photoCount = draft.observations.length;
  const spoilers = revealingClues(draft.report);
  return envelope(questionnaire, photoCount, [context({
    questionnaire, photoCount, draft: writerDraft(draft), ...(spoilers.length ? { spoilers } : {}),
  })], draft);
}

export type MockTransport = (body: ReturnType<typeof envelope>, signal: AbortSignal) => Promise<unknown>;

// Before counting, ensure the private SDK can only send the two application bodies.
export function validatePrivateBody(body: Parameters<MockTransport>[0]): boolean {
  try {
    const content = body.input[0].content;
    const first = content[0];
    if (first.type !== "input_text" || !hasFields(first, ["type", "text"]) ||
        typeof first.text !== "string" || body.max_output_tokens !== outputLimit) return false;
    const input = JSON.parse(first.text);
    const { questionnaire: quiz, photoCount: count } = input;
    if (!isQuizSummary(quiz) || !Number.isInteger(count) || count < 1 || count > 5) return false;
    if (body.text.format.name === "wrapped_review") {
      const draft = decodeWriter(input.draft, quiz, Array(count));
      return isDeepStrictEqual(body, editorRequest(quiz, draft));
    }
    if (!hasFields(input, ["questionnaire", "photoCount"]) || content.length !== count * 2 + 1 ||
        !isDeepStrictEqual(body, envelope(quiz, count, content))) return false;
    for (let i = 1; i < content.length; i += 2) {
      const info = content[i], image = content[i + 1];
      if (info.type !== "input_text" || image.type !== "input_image" || image.detail !== "auto"
        || !image.image_url.startsWith("data:image/png;base64,") || !hasFields(image, ["type", "detail", "image_url"])
        || !hasFields(info, ["type", "text"])) return false;
      const row = JSON.parse(info.text);
      const keys = ["photo", "framing", "brightness"];
      if (!hasFields(row, keys) && !hasFields(row, [...keys, "subjectPoint"])) return false;
      if (row.photo !== (i + 1) / 2 || typeof row.framing !== "string" || typeof row.brightness !== "string"
        || !["portrait", "square", "landscape"].includes(row.framing)
        || !["low", "medium", "high"].includes(row.brightness)) return false;
      if (Object.hasOwn(row, "subjectPoint")) {
        const p = row.subjectPoint;
        if (!hasFields(p, ["xPercent", "yPercent"]) ||
          !Object.values(p).every(v => typeof v === "number" && v >= 0 && v <= 100)) return false;
      }
    }
    return true;
  } catch { return false; }
}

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

export type Inspection = {
  stage: "writer" | "editor";
  branch?: "high" | "low";
  issue?: Issue | "response" | "json" | "report-refused" | "report-incomplete";
  field?: string;
};

export async function generateReport(
  transport: MockTransport, quiz: QuizSummary, frames: FrameSummary[], images: Buffer[], parent: AbortSignal,
  points: (Point | null)[] = frames.map(() => null), timeoutMs = generationTimeoutMs,
  format: "rehearsal" | "compact" = "rehearsal",
  inspect?: (event: Inspection) => void,
) {
  if (!frames.length || frames.length !== images.length || frames.length !== points.length) throw new Error("Missing photo");
  const signal = AbortSignal.any([parent, AbortSignal.timeout(timeoutMs)]);
  signal.throwIfAborted();
  if (format !== "compact" && format !== "rehearsal") throw new Error("Invalid transport");
  const cancelled = Promise.withResolvers<never>();
  const onAbort = () => cancelled.reject(new Error("Generation stopped"));
  signal.addEventListener("abort", onAbort, { once: true });
  async function run(body: Parameters<MockTransport>[0]) {
    signal.throwIfAborted();
    try {
      const value = await Promise.race([transport(body, signal), cancelled.promise]);
      signal.throwIfAborted();
      return readCompletion(value);
    } finally {
      body.input[0].content.length = 0;
    }
  }
  let stage: Inspection["stage"] = "writer";
  let branch: Inspection["branch"];
  try {
    const value = await run(writerRequest(quiz, frames, images, points));
    if (record(value) && record(value.report)) {
      const tag = value.report.branch;
      if (tag === "high" || tag === "low") branch = tag;
    }
    const draft = decodeWriter(value, quiz, frames);
    branch = draft.report.branch;
    inspect?.({ stage, branch });
    stage = "editor";
    const review = await run(editorRequest(quiz, draft));
    const result = reviewedReply(draft, review, quiz, frames);
    inspect?.({ stage, branch });
    return result;
  } catch (error) {
    const issue = error instanceof WritingError ? error.issue : error instanceof ReportFailure ? error.reason :
      error instanceof SyntaxError ? "json" : "response";
    inspect?.({ stage, branch, issue, field: error instanceof WritingError ? error.field : undefined });
    throw error;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
