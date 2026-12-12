import { createHmac, timingSafeEqual } from "node:crypto";
import { parsePicks, storyCatalog, storySchema } from "../../app/story.ts";
import { generateText, type GeminiConfig } from "../gemini.ts";
import { hasFields, isFrameSummary, isQuizSummary, type PhotoReceipt, type ReportInput } from "./context.ts";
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

const instructions = `Compose one Cheater Wrapped card set from the supplied quiz, visible details and MediaPipe framing summaries.
Select the best matching entries in the supplied writing catalog. Use the zero-based array index for type, excuse and partner,
and the exact location ID for spot. Return integer story values from 0 to 100 for score, caught and lavender.
Use visual motifs and framing across the whole photo set to stage the scene, and the quiz context to select compatible writing.
For example, a book can suggest the library backdrop. Use the quiz alone for story context when no objects are visible.
Treat the values as editorial story beats. Do not assess any real person's character, behaviour, fidelity, health,
sexuality or relationships from appearance or demographic traits. Never identify a person. Return only the requested fields.`;

export async function generateReport(input: ReportInput, config: GeminiConfig, signal: AbortSignal) {
  const { quiz, photos } = input;
  const result = await generateText(config, {
    instructions,
    text: JSON.stringify({
      quiz,
      photos: photos.map(({ frame, receipt }) => ({ mediaPipe: frame, observations: receipt.observations })),
      catalog: storyCatalog(quiz.attraction),
    }),
    schema: storySchema(quiz.attraction), maxOutputTokens: 2048,
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  });
  return parsePicks(JSON.parse(result), quiz.attraction);
}
