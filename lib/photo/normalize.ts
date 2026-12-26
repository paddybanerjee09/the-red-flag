import { execFile } from "node:child_process";
import { join } from "node:path";

import { fileByteLimit } from "./batch.ts";

export const MAX_ENCODED_BYTES = fileByteLimit;
const decoderLimit = 50 * 1024 * 1024;

/** Decode one still as a full-size, oriented PNG without embedded metadata. */
export async function normalizePhoto(
  bytes: Uint8Array, mime: string, remaining = decoderLimit, signal?: AbortSignal,
): Promise<Buffer | null> {
  const result = await normalizeBatchPhoto(bytes, mime, remaining, { signal });
  return Buffer.isBuffer(result) ? result : null;
}

/** Distinguish size failures from invalid inputs, timeouts and process errors. */
export async function normalizeBatchPhoto(
  bytes: Uint8Array, mime: string, remaining: number,
  { signal, singleLimit = decoderLimit, timeoutMs = 12_000 }: {
    signal?: AbortSignal; singleLimit?: number; timeoutMs?: number;
  } = {},
): Promise<Buffer | "png-too-large" | "batch-too-large" | "conversion-timeout" | null> {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) return null;
  if (!Number.isSafeInteger(singleLimit) || singleLimit < 1 || singleLimit > decoderLimit) return null;
  if (signal?.aborted || !Number.isSafeInteger(remaining) || remaining < 1 || !bytes.byteLength || bytes.byteLength > MAX_ENCODED_BYTES
    || !["image/jpeg", "image/png", "image/webp"].includes(mime)) return null;

  return new Promise(resolve => {
    const decoder = join(process.cwd(), "lib/photo/decode.mjs");
    const args = ["--max-old-space-size=96", decoder, mime, String(singleLimit), String(remaining)];
    const timer = AbortSignal.timeout(timeoutMs);
    const child = execFile(process.execPath, args, {
      signal: signal ? AbortSignal.any([signal, timer]) : timer,
      windowsHide: true,
      env: { SystemRoot: process.env.SystemRoot, NODE_ENV: process.env.NODE_ENV },
      encoding: "buffer",
      killSignal: "SIGKILL",
      maxBuffer: Math.min(remaining, singleLimit),
    }, (error, output) => {
      if (signal?.aborted) return resolve(null);
      if (timer.aborted) return resolve("conversion-timeout");
      if (error?.code === 2) return resolve("png-too-large");
      if (error?.code === 3) return resolve("batch-too-large");
      resolve(error || !output.length ? null : output);
    });
    child.stdin?.on("error", () => child.kill("SIGKILL")).end(bytes);
  });
}
