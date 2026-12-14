import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { parsePicks, storyCatalog, storySchema } from "../../app/story.ts";
import { generateText, parseJson, type GeminiConfig } from "../gemini.ts";
import { hasFields, isFrameSummary, isQuizSummary, type PhotoReceipt, type ReportInput } from "./context.ts";
import { rubric } from "./calibration.ts";
import { photoLimit } from "./edition.ts";

// A signature binds each observation list to an actual photo response in this
// session. No server-side photo cache or instance affinity is needed.
export function signPhoto(key: string, session: string, observations: string[]): PhotoReceipt {
  const proof = createHmac("sha256", key)
    .update(JSON.stringify(["wrapped-photo-v1", session, observations])).digest("base64url");
  return { observations, proof };
}

function verifiedReceipt(value: unknown, key: string, session: string): value is PhotoReceipt {
  if (!hasFields(value, ["observations", "proof"]) || typeof value.proof !== "string"
    || !Array.isArray(value.observations) || !value.observations.every(label => typeof label === "string")) return false;
  const expected = signPhoto(key, session, value.observations);
  const proof = Buffer.from(value.proof);
  return proof.length === expected.proof.length && timingSafeEqual(proof, Buffer.from(expected.proof));
}

export function isReportInput(value: unknown, key: string, session: string): value is ReportInput {
  return hasFields(value, ["quiz", "photos"]) && isQuizSummary(value.quiz)
    && Array.isArray(value.photos) && value.photos.length > 0 && value.photos.length <= photoLimit
    && value.photos.every(photo => hasFields(photo, ["frame", "receipt"])
      && isFrameSummary(photo.frame) && verifiedReceipt(photo.receipt, key, session));
}

const instructions = `Compose one Cheater Wrapped card set from the supplied visible details, MediaPipe framing summaries and quiz.
The photos carry the signal. Compute score, caught and lavender with the rubric below:
start score at 50, caught at 45 and lavender at 30. Add the listed change once for each distinct observation
across the whole photo set, even if it appears in several photos. Then clamp each value to 2 through 98.
The quiz may move any value by at most 5. Use the full range: strong signals belong near the ends, and a set with
no observations stays near the starting values. Return integers.
Then select the best matching entries in the supplied writing catalog. Use the zero-based array index for type,
excuse and partner, and the exact location ID for spot. Base every selection on the observations first. For example,
a book can suggest the library, gym equipment the gym-minded partner, and a club or bar the bar or club.
Use the quiz only to break ties or when no objects are visible. The catalog order carries no meaning.
Treat the values as editorial story beats. Do not assess any real person's character, behaviour, fidelity, health,
sexuality or relationships from appearance or demographic traits. Never identify a person. Return only the requested fields.

Rubric:
${rubric}`;

export const reportTimeout = 60_000;

// A fresh catalog order for each request, so list position never decides a pick.
export type Order = (length: number) => number[];
export const shuffled: Order = length => {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};

export async function generateReport(input: ReportInput, config: GeminiConfig, signal: AbortSignal, order = shuffled) {
  const { quiz, photos } = input;
  const { spot, ...lists } = storyCatalog(quiz.attraction);
  const orders = Object.fromEntries(Object.entries(lists).map(([key, list]) => [key, order(list.length)])) as
    Record<keyof typeof lists, number[]>;
  const catalog = {
    ...Object.fromEntries(Object.entries(lists).map(([key, list]) =>
      [key, orders[key as keyof typeof lists].map(i => list[i])])),
    spot,
  };
  const result = await generateText(config, {
    instructions,
    text: JSON.stringify({
      photos: photos.map(({ frame, receipt }) => ({ observations: receipt.observations, mediaPipe: frame })),
      quiz,
      catalog,
    }),
    schema: storySchema(quiz.attraction), maxOutputTokens: 2048,
    signal: AbortSignal.any([signal, AbortSignal.timeout(reportTimeout)]),
  });
  // Validate against the shuffled lists, then map each index back to the authored order.
  const picks = parsePicks(parseJson(result), quiz.attraction);
  return { ...picks, type: orders.type[picks.type], excuse: orders.excuse[picks.excuse], partner: orders.partner[picks.partner] };
}
