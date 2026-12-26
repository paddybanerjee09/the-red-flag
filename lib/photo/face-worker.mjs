// Server-only IPC. One local process per batch, without app secrets or user metadata.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, join } from "node:path";
import { normalizedLimit } from "./edition.ts";
import { hasFields, isExpression, isRegion } from "./context.ts";

const script = join(process.cwd(), "lib/photo/face_recheck.py");
export const maxBatchBytes = normalizedLimit;
export const budgetMs = 10_000;
export const timeoutError = () => Object.assign(Error("Face recheck exceeded the 10 s cap."), { code: "FACE_TIMEOUT" });

export function isObservation(value) {
  return hasFields(value, ["width", "framing", "brightness", "faces"])
    && Number.isInteger(value.width) && value.width > 0 && value.width <= 2048
    && ["portrait", "landscape", "square"].includes(value.framing)
    && ["low", "medium", "high"].includes(value.brightness)
    && Array.isArray(value.faces) && value.faces.length <= 7
    && value.faces.every(face => hasFields(face, ["region", "featuresVisible", "expression"])
      && isRegion(face.region) && typeof face.featuresVisible === "boolean" && isExpression(face.expression));
}

// One timer for the whole batch, including process startup, I/O, inference and
// comparison. With a serial worker this also caps the time spent on any photo.
export async function runFaceWorker(python, pngs, launch, finalCheck, signal) {
  signal?.throwIfAborted();
  if (!python || !isAbsolute(python)) throw Error("Specify an absolute virtual-environment Python path.");
  if (!Array.isArray(pngs) || pngs.length < 1 || pngs.length > 5
    || ![...pngs].every(image => Buffer.isBuffer(image) && image.length > 0)
    || pngs.reduce((n, png) => n + png.length, 0) > maxBatchBytes) throw Error("Invalid comparison batch.");

  const venv = dirname(dirname(python));
  const start = performance.now();
  const output = await new Promise((resolve, reject) => {
    let stopped;
    let closed = false;
    let released = false;
    const args = ["-I", "-B", script];
    if (finalCheck) args.push("--preload");
    if (signal) args.push("--bind");
    const child = launch(python, args, {
      cwd: venv, windowsHide: true, timeout: budgetMs, killSignal: "SIGKILL", maxBuffer: 32 * 1024,
      env: {
        SystemRoot: process.env.SystemRoot, TEMP: venv, TMP: venv, TMPDIR: venv,
        MPLCONFIGDIR: join(venv, "mpl-cache"), OPENBLAS_NUM_THREADS: "1",
      },
    }, (error, text) => {
      closed = true;
      signal?.removeEventListener("abort", cancel);
      if (stopped) reject(stopped);
      else if (error) reject(error.killed && error.code !== "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" ? timeoutError() : Error("Face process failed."));
      else if (!released) reject(Error("Premature face process response."));
      else resolve(text);
    });

    function stop(error) {
      if (closed || stopped) return;
      stopped = error;
      child.stdin.destroy();
      child.kill("SIGKILL"); // Wait for execFile to finish before releasing the batch.
    }
    function cancel() { stop(Error("Face recheck cancelled.")); }
    child.stdin.on("error", () => stop(Error("Face process input failed.")));
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) return cancel();

    function send(cleared) {
      if (closed || stopped || child.killed) return;
      if (cleared !== true) return stop(Error("Final check blocked."));
      if (performance.now() - start >= budgetMs) return stop(timeoutError());
      released = true;
      // Keep even the batch header out of the pipe until the last check passes.
      child.stdin.write(Buffer.from([pngs.length]));
      for (const png of pngs) {
        const length = Buffer.alloc(4);
        length.writeUInt32BE(png.length);
        child.stdin.write(length);
        child.stdin.write(png);
      }
      child.stdin.end();
    }
    if (finalCheck) Promise.resolve().then(finalCheck).then(send).catch(stop);
    else send(true);
  });
  let observations;
  try { observations = JSON.parse(output); }
  catch { throw Error("Invalid face process response."); }
  if (!Array.isArray(observations) || observations.length !== pngs.length) throw Error("Invalid face process response.");
  return { observations, start };
}

// The service also compares each digest against the earlier screening verdict,
// then checks the selected region and agreement with the browser's expression.
export async function detectBatch(python, pngs, signal, launch = execFile) {
  if (!(signal instanceof AbortSignal)) throw Error("Missing cancellation signal.");
  const { observations, start } = await runFaceWorker(python, pngs, launch, undefined, signal);
  signal.throwIfAborted();
  for (const [i, row] of observations.entries()) {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw Error("Invalid face process response.");
    const { digest, ...frame } = row;
    if (!isObservation(frame) || digest !== createHash("sha256").update(pngs[i]).digest("hex")) {
      throw Error("Invalid face process response.");
    }
  }
  if (performance.now() - start >= budgetMs) throw timeoutError();
  return observations;
}
