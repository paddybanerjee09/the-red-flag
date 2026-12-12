import { generateText, type GeminiConfig } from "./gemini.ts";
import { scenes } from "./story.ts";

const headers = { "Cache-Control": "private, no-store" };
const fallback = () => new Response(null, { status: 204, headers });
const partnerPronouns = new Map([
  ["Male", "he/him"],
  ["Female", "she/her"],
  ["Both", "they/them"],
  ["Other", "they/them"],
]);

async function sceneContext(request: Request) {
  const { headers, body } = request;
  const site = headers.get("sec-fetch-site");
  const origin = headers.get("origin");
  const url = new URL(request.url);
  if (!body || url.search || headers.get("x-wrapped-request") !== "1" ||
      headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
      headers.has("content-encoding") || (site && site !== "same-origin") ||
      (!site && origin && origin !== url.origin)) return;

  // Bound streamed input too, including requests without a Content-Length.
  const reader = body.getReader();
  const bytes = new Uint8Array(128);
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return;
      }
      bytes.set(value, size);
      size += value.length;
    }
  } finally {
    reader.releaseLock();
  }

  const data = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
  const datePartnerPronouns = partnerPronouns.get(data?.attraction);
  if (!datePartnerPronouns || Object.keys(data).length !== 2 || !Array.isArray(data.choices) ||
      data.choices.length !== 3 || !data.choices.every(Number.isInteger)) return;

  const choices: number[] = data.choices;
  const questions = scenes(choices[0]);
  const selected = questions.map(({ prompt, answers }, i) => ({ prompt, answer: answers[choices[i]] }));
  if (selected.some(scene => !scene.answer)) return;
  return { datePartnerPronouns, scenes: selected };
}

const instructions = `Write the final Cheater Wrapped caption in one dry, deadpan sentence under 140 characters.
Report a specific consequence of the final choice with a callback to an earlier detail.
Use datePartnerPronouns only for the date partner. Describe the event without addressing the reader or using pronouns for the main subject.
Avoid names, stereotypes, labels, scores, diagnoses, disclaimers and predictions about fidelity.
Write plain text with no headings or quotes.`;

export function createWrappedReport(config: GeminiConfig) {
  let active = 0;
  let total = 0;
  let windowEnd = 0;
  return async function POST(request: Request) {
    const context = await sceneContext(request).catch(() => undefined);
    if (!context) return new Response(null, { status: 400, headers });
    if (!config.key || request.signal.aborted) return fallback();

    if (Date.now() >= windowEnd) {
      total = 0;
      windowEnd = Date.now() + 60_000;
    }
    if (total >= 60 || active >= 3) return fallback();
    total++;
    active++;
    try {
      const detail = await generateText(config, {
        instructions, text: JSON.stringify(context), maxOutputTokens: 512,
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(6000)]),
      });
      if (request.signal.aborted || detail.length > 140 ||
        /[\r\n<>]|https?:|\b(?:you|your|yours|fictional|satirical|speculative|parody)\b/i.test(detail)) return fallback();
      return Response.json({ detail }, { headers });
    } catch {
      return fallback();
    } finally {
      active--;
    }
  };
}
