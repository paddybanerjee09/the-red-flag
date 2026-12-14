import { randomUUID } from "node:crypto";
import { generateText, type GeminiConfig } from "../gemini.ts";
import { observations, parseAnalysis, photoCards, visionPrompt, visionSchema } from "./calibration.ts";
import type { PhotoEdition } from "./edition.ts";
import { MAX_ENCODED_BYTES, normalizePhoto } from "./normalize.ts";
import { generateReport, isReportInput, reportTimeout, signPhoto, type Order } from "./report.ts";

// Why a request failed, for whoever runs the server: on in development, or with
// PHOTO_DEBUG=1. Never logs photos, request bodies, model output or the key.
function logFailure(stage: string, error: unknown, limit: number) {
  if (process.env.NODE_ENV !== "development" && process.env.PHOTO_DEBUG !== "1") return;
  const reason = error instanceof DOMException && error.name === "TimeoutError" ? `timed out after ${limit / 1000} s`
    : error instanceof DOMException && error.name === "AbortError" ? "cancelled by the browser"
    : error instanceof SyntaxError ? "the model returned malformed JSON"
    : error instanceof Error ? error.message : "unknown error";
  console.warn(`[photo] ${stage} unavailable: ${reason}`);
}

const noStore = { "Cache-Control": "private, no-store" };
const rejected = () => Response.json({ state: "rejected" }, { status: 422, headers: noStore });
const unavailable = (status = 503) => Response.json({ state: "unavailable" }, { status, headers: noStore });

async function readBounded(request: Request, max: number) {
  const size = request.headers.get("content-length");
  if (!request.body || (size !== null && (!/^\d+$/.test(size) || Number(size) > max))) return;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => {});
  }, 10_000);
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) {
        await reader.cancel();
        return;
      }
      chunks.push(value);
    }
    if (!expired && length && (size === null || length === Number(size))) return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
}

const photoTimeout = 25_000;

async function describe(bytes: Buffer, config: GeminiConfig, signal: AbortSignal): Promise<PhotoEdition> {
  const text = await generateText(config, {
    instructions: visionPrompt,
    text: "Describe visible photo features using the schema. Omit features that are not visible.",
    image: { bytes, mime: "image/png" }, schema: visionSchema, maxOutputTokens: 4096,
    signal: AbortSignal.any([signal, AbortSignal.timeout(photoTimeout)]),
  });
  const analysis = parseAnalysis(JSON.parse(text));
  return { source: "vision", observations: observations(analysis), cards: photoCards(analysis) };
}

export function createPhotoService(config: GeminiConfig & { order?: Order }) {
  // Per-instance bounds, including a shared ceiling if cookies are discarded.
  const attempts = new Map<string, number>();
  let windowEnd = 0;
  let total = 0;
  let active = 0;

  function sessionFor(request: Request) {
    return request.headers.get("cookie")?.match(/(?:^|;\s*)photo_session=([a-f\d-]{36})(?=;|$)/)?.[1];
  }

  function GET(request: Request) {
    const session = sessionFor(request) ?? randomUUID();
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    return Response.json({ vision: Boolean(config.key) }, { headers: {
      ...noStore, "Set-Cookie": "photo_session=" + session + "; HttpOnly; Path=/api/photo; SameSite=Strict; Max-Age=1800" + secure,
    } });
  }

  async function readPhoto(request: Request) {
    const mime = request.headers.get("content-type")?.toLowerCase();
    if (!config.key || !mime || !["image/png", "image/jpeg", "image/webp"].includes(mime)
      || request.headers.get("x-photo-consent") !== "permission,gemini") return;
    const raw = await readBounded(request, MAX_ENCODED_BYTES);
    if (!raw) return;
    try {
      return await normalizePhoto(raw, mime);
    } finally {
      raw.fill(0);
    }
  }

  async function POST(request: Request) {
    const session = sessionFor(request);
    const action = request.headers.get("x-photo-request");
    if (!session || !config.key || (action !== "1" && action !== "wrapped")
      || (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")
      || request.headers.has("content-encoding") || new URL(request.url).search) return rejected();
    if (Date.now() >= windowEnd) {
      windowEnd = Date.now() + 60_000;
      attempts.clear();
      total = 0;
    }
    const count = attempts.get(session) ?? 0;
    if (count >= 12 || total >= 60 || active >= 3) return unavailable(429);
    attempts.set(session, count + 1);
    total++;
    active++;
    if (action === "wrapped") {
      try {
        if (request.headers.get("content-type") !== "application/json"
          || request.headers.get("x-photo-consent") !== "permission,gemini,quiz") return rejected();
        const raw = await readBounded(request, 8192).catch(() => undefined);
        if (!raw || request.signal.aborted) return rejected();
        let input: unknown;
        try { input = JSON.parse(raw.toString("utf8")); } catch { return rejected(); }
        if (!isReportInput(input, config.key, session)) return rejected();
        const picks = await generateReport(input, config, request.signal, config.order);
        return Response.json({ picks }, { headers: noStore });
      } catch (error) {
        logFailure("report", error, reportTimeout);
        return unavailable();
      } finally {
        active--;
      }
    }
    // Never echo request contents or decoder errors.
    const image = await readPhoto(request).catch(() => undefined);
    if (!image || request.signal.aborted) {
      image?.fill(0);
      active--;
      return rejected();
    }

    // Signal the end of validation before starting inference.
    const key = config.key;
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          controller.enqueue(encoder.encode('{"state":"analyzing"}\n'));
          let result;
          try {
            const edition = await describe(image, config, request.signal);
            const { proof } = signPhoto(key, session, edition.observations);
            result = { state: "complete", edition, proof };
          } catch (error) {
            logFailure("photo analysis", error, photoTimeout);
            result = { state: "unavailable" };
          }
          if (!request.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(result) + "\n"));
          controller.close();
        } finally {
          image.fill(0);
          active--;
        }
      },
    });
    return new Response(stream, { headers: { ...noStore, "Content-Type": "application/x-ndjson" } });
  }

  return { GET, POST };
}
