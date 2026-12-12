import { execFile } from "node:child_process";
import { join } from "node:path";

export const MAX_ENCODED_BYTES = 8 * 1024 * 1024;

/** Decode one still as a full-size, oriented PNG without embedded metadata. */
export async function normalizePhoto(bytes: Uint8Array, mime: string): Promise<Buffer | null> {
  if (!bytes.byteLength || bytes.byteLength > MAX_ENCODED_BYTES
    || !["image/jpeg", "image/png", "image/webp"].includes(mime)) return null;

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
    child.stdin?.on("error", () => child.kill("SIGKILL")).end(bytes);
  });
}
