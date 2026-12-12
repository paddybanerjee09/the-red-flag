import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { observations, parseAnalysis, photoCards, visionPrompt, visionSchema, type PhotoAnalysis } from "./calibration.ts";
import { demos, type DemoId, type PhotoEdition } from "./edition.ts";
import { authorizePhoto, MAX_ENCODED_BYTES, type SafetyCheck } from "./safety.ts";

// Only these exact, reviewed synthetic assets can run without a public upload provider.
const reviewed = {
  studio: {
    hash: "76c72cc801f06e9ab02d0f5ffad6c3ce1c4e4c8b750db27e4e108c356204d3e3",
    details: ["red_clothing", "sunglasses", "cinematic_lighting"],
  },
  sunday: {
    hash: "91e95b0981ea0ab111ec0b42034094ef1c7323f9455310277d8a3f4078dcdda7",
    details: ["pet_visible", "flowers_visible", "book_visible"],
  },
} as const;

type Config = {
  publicUploads: boolean;
  check?: SafetyCheck;
  key?: string;
  model: string;
  transport?: typeof fetch;
};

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

type Approved = { bytes: Buffer; mime: "image/webp"; demo: DemoId } | { bytes: Buffer; mime: "image/png"; demo?: never };

function edition(analysis: PhotoAnalysis, source: PhotoEdition["source"]): PhotoEdition {
  return { source, observations: observations(analysis), cards: photoCards(analysis) };
}

// Keep the only external call private. It receives server-owned bytes from the current request.
async function describe(image: Approved, config: Config, session: string, signal: AbortSignal) {
  if (config.key) {
    const response = await (config.transport ?? fetch)("https://api.openai.com/v1/responses", {
      method: "POST", redirect: "error", cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
      headers: { Authorization: "Bearer " + config.key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model, store: false, max_output_tokens: 2400,
        safety_identifier: createHash("sha256").update(session).digest("hex"),
        instructions: visionPrompt,
        input: [{ role: "user", content: [
          { type: "input_text", text: "Describe visible photo features using the schema." },
          { type: "input_image", image_url: "data:" + image.mime + ";base64," + image.bytes.toString("base64") },
        ] }],
        text: { format: { type: "json_schema", name: "photo_features", strict: true, schema: visionSchema } },
      }),
    });
    if (!response.ok) throw new Error("Vision unavailable");
    const result = await response.json();
    const messages = result?.output?.filter((item: { type: string }) => item.type === "message");
    const message = messages?.[0];
    if (result?.status !== "completed" || messages?.length !== 1 || message?.content?.length !== 1
      || (message.status !== undefined && message.status !== "completed")
      || message.content[0]?.type !== "output_text" || typeof message.content[0].text !== "string") {
      throw new Error("Incomplete vision output");
    }
    return edition(parseAnalysis(JSON.parse(message.content[0].text)), "vision");
  }
  if (!image.demo) throw new Error("Vision unavailable");
  // Authored observations for a known demo, never a simulated safety/model result.
  const features = reviewed[image.demo].details.map(id => ({ id, state: "present", visibility_confidence: 1, evidence: id }));
  return edition(parseAnalysis({ schema_version: "2.0", image_quality: "adequate", features }), "reviewed");
}

export function createPhotoService(config: Config) {
  const enabled = Boolean(config.publicUploads && config.check && config.key);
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
    return Response.json({ uploads: enabled, vision: Boolean(config.key) }, { headers: {
      ...noStore, "Set-Cookie": "photo_session=" + session + "; HttpOnly; Path=/api/photo; SameSite=Strict; Max-Age=1800" + secure,
    } });
  }

  async function approve(request: Request): Promise<Approved | undefined> {
    const mime = request.headers.get("content-type")?.toLowerCase();
    if (mime === "application/json") {
      const body = await readBounded(request, 128);
      if (!body) return;
      const input = JSON.parse(body.toString("utf8"));
      if (!input || Object.keys(input).length !== 1) return;
      const demo = demos.find(item => item.id === input.demo)?.id;
      if (!demo) return;
      const bytes = await readFile(join(process.cwd(), "public", "assets", "demos", demo + ".webp"));
      if (createHash("sha256").update(bytes).digest("hex") !== reviewed[demo].hash) return;
      return { bytes, demo, mime: "image/webp" };
    }
    if (!enabled || !config.check || !mime || !["image/png", "image/jpeg", "image/webp"].includes(mime)
      || request.headers.get("x-photo-consent") !== "adults,permission,external-ai") return;
    const raw = await readBounded(request, MAX_ENCODED_BYTES);
    if (!raw) return;
    try {
      const bytes = await authorizePhoto(raw, mime, config.check);
      if (bytes) return { bytes, mime: "image/png" };
    } finally {
      raw.fill(0);
    }
  }

  async function POST(request: Request) {
    const session = sessionFor(request);
    if (!session || request.headers.get("x-photo-request") !== "1"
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
    let approved: Approved | undefined;
    try {
      approved = await approve(request);
    } catch {
      // Never echo request contents or provider errors.
    }
    if (!approved || request.signal.aborted) {
      approved?.bytes.fill(0);
      active--;
      return rejected();
    }

    // Flush the approval stage before inference so the client can show genuine progress.
    const image = approved;
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          controller.enqueue(encoder.encode('{"state":"analyzing"}\n'));
          let result;
          try {
            result = { state: "complete", edition: await describe(image, config, session, request.signal) };
          } catch {
            result = { state: "unavailable" };
          }
          if (!request.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(result) + "\n"));
          controller.close();
        } finally {
          image.bytes.fill(0);
          active--;
        }
      },
    });
    return new Response(stream, { headers: { ...noStore, "Content-Type": "application/x-ndjson" } });
  }

  return { GET, POST };
}
