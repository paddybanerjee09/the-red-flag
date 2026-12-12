import { isFrameSummary, type FrameSummary } from "../photo/context.ts";
import { photoLimit } from "../photo/edition.ts";

/** One cancellable worker for the entire selection. Never commit a partial batch. */
export async function analyzeFrames(files: File[], signal: AbortSignal): Promise<FrameSummary[]> {
  signal.throwIfAborted();
  const count = files.length;
  if (!count || count > photoLimit || files.some(file =>
    !file.size || file.size > 8 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)
  )) throw new Error("Invalid photo selection.");

  const deadline = AbortSignal.any([signal, AbortSignal.timeout(90_000)]);
  const worker = new Worker(new URL("./vision.worker.ts", import.meta.url));
  let abort: (() => void) | undefined;
  try {
    return await new Promise<FrameSummary[]>((resolve, reject) => {
      abort = () => reject(deadline.reason);
      deadline.addEventListener("abort", abort, { once: true });
      const fail = () => reject(new Error("Local image analysis failed."));
      worker.onerror = worker.onmessageerror = fail;
      worker.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (Array.isArray(data) && data.length === count && Array.from(data).every(isFrameSummary)) resolve(data);
        else fail();
      };
      worker.postMessage(files);
    });
  } finally {
    if (abort) deadline.removeEventListener("abort", abort);
    worker.terminate();
  }
}
