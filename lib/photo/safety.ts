import { execFile } from "node:child_process";
import { join } from "node:path";

export const MAX_ENCODED_BYTES = 8 * 1024 * 1024;
const categories = ["nudity", "sexual", "graphicHarm", "childSafety", "age", "consent"];

// A trusted server adapter must supply every verdict. There is intentionally
// no default implementation or fallback for a missing local safety service.
export type SafetyCheck = (image: Buffer, signal: AbortSignal) => Promise<unknown>;

export function safetyVerdict(result: unknown): "allow" | "block" | "uncertain" {
  if (typeof result !== "object" || !result || Array.isArray(result)
    || Reflect.ownKeys(result).length !== categories.length) return "uncertain";
  const decisions = categories.map(key => Object.getOwnPropertyDescriptor(result, key)?.value);
  if (decisions.includes("block")) return "block";
  return decisions.every(value => value === "allow") ? "allow" : "uncertain";
}

function decode(bytes: Uint8Array, mime: string): Promise<Buffer | null> {
  return new Promise(resolve => {
    const decoder = join(process.cwd(), "lib/photo/decode.mjs");
    const child = execFile(process.execPath, ["--max-old-space-size=96", decoder, mime], {
      windowsHide: true,
      env: { SystemRoot: process.env.SystemRoot, NODE_ENV: process.env.NODE_ENV },
      encoding: "buffer",
      timeout: 12_000,
      killSignal: "SIGKILL",
      maxBuffer: 50 * 1024 * 1024,
    }, (error, output) => {
      resolve(error || !output.length ? null : output);
    });
    child.stdin?.on("error", () => child.kill("SIGKILL")).end(Buffer.from(bytes));
  });
}

/** Authorize exactly one full-size, metadata-free PNG. All failures reject. */
export async function authorizePhoto(
  bytes: Uint8Array, mime: string, evaluate: SafetyCheck, safetyTimeoutMs = 5000,
): Promise<Buffer | null> {
  if (!bytes.byteLength || bytes.byteLength > MAX_ENCODED_BYTES
    || !["image/jpeg", "image/png", "image/webp"].includes(mime)
    || !Number.isSafeInteger(safetyTimeoutMs) || safetyTimeoutMs <= 0
    || typeof evaluate !== "function") return null;

  try {
    const image = await decode(bytes, mime);
    if (!image) return null;
    const candidate = Buffer.from(image);
    const controller = new AbortController();
    const deadline = performance.now() + safetyTimeoutMs;
    const timer = setTimeout(() => controller.abort(), safetyTimeoutMs);
    try {
      const expired = new Promise<null>(resolve => {
        controller.signal.addEventListener("abort", () => resolve(null), { once: true });
      });
      const verdict = await Promise.race([evaluate(candidate, controller.signal), expired]);
      // A synchronous evaluator can delay the timer. Check elapsed time too.
      if (!controller.signal.aborted && performance.now() < deadline
        && safetyVerdict(verdict) === "allow" && image.equals(candidate)) return image;
    } finally {
      clearTimeout(timer);
      candidate.fill(0);
    }
  } catch {
    // Do not log decoder or classifier exceptions that could contain image data.
  }
  return null;
}
