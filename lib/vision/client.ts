import { fileByteLimit } from "../photo/edition.ts";
import { hasFields, isRegion, type FrameSummary, type Region } from "../photo/context.ts";

export type FaceOption = { region: Region };

type Ready = Pick<FrameSummary, "framing" | "brightness"> & {
  status: "ready";
  faces: FaceOption[];
  // Local evidence only. Never put these boxes in a manifest or a provider request.
  people: Region[];
};
export type PhotoCheck = Ready | { status: "error"; reason: "technical" | "permission" | "empty" };

const technical = { status: "error", reason: "technical" } as const;
const unavailable = Symbol("detector unavailable");

function startWorker() {
  return new Worker(new URL("./vision.worker.ts", import.meta.url), { name: "face" });
}

// A batch is created only after permission. Reuse one worker across its sequential checks.
export class PhotoWorkers {
  private worker?: Worker;
  readonly timeoutMs: number;

  constructor(mode: "interactive" | "evaluation" = "interactive") {
    // A cold model load on a power-limited machine can exceed the UI deadline.
    this.timeoutMs = mode === "evaluation" ? 25_000 : 5_000;
  }

  get() {
    return this.worker ??= startWorker();
  }

  close() {
    this.worker?.terminate();
    this.worker = undefined;
  }
}

async function request(file: File, photoId: string, signal: AbortSignal, batch?: PhotoWorkers) {
  signal.throwIfAborted();
  const worker = batch ? batch.get() : startWorker();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  let reusable = false;
  try {
    return await new Promise<unknown>((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener("abort", cancel, { once: true });
      timer = setTimeout(() => resolve(unavailable), batch?.timeoutMs ?? 5_000);
      worker.onerror = worker.onmessageerror = () => resolve(unavailable);
      worker.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (data && typeof data === "object" && "photoId" in data &&
          typeof data.photoId === "string" && data.photoId !== photoId) return;
        reusable = !!data && typeof data === "object" && "photoId" in data && data.photoId === photoId;
        resolve(data);
      };
      worker.postMessage({ kind: "face", photoId, file });
    });
  } finally {
    clearTimeout(timer);
    if (cancel) signal.removeEventListener("abort", cancel);
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    if (!batch) worker.terminate();
    else if (!reusable || signal.aborted) batch.close();
  }
}

function readCheck(data: unknown, photoId: string): PhotoCheck {
  const local = hasFields(data, ["photoId", "source", "width", "framing", "brightness", "faces", "people"])
    && (data.source === "mediapipe" || data.source === "blank");
  if (!local && !hasFields(data, ["photoId", "eligibility", "width", "framing", "brightness", "faces", "people"])) return technical;
  if (data.photoId !== photoId) return technical;
  const { eligibility, width, framing, brightness, faces, people } = data;
  if (eligibility === "blocked" || eligibility === "uncertain") return { status: "error", reason: "permission" };
  if ((!local && eligibility !== "allowed") || !Array.isArray(faces) || faces.length > 7 ||
    !Array.isArray(people) ||
    typeof width !== "number" || !Number.isInteger(width) || width < 1 || width > 2048 ||
    (framing !== "portrait" && framing !== "landscape" && framing !== "square") ||
    (brightness !== "low" && brightness !== "medium" && brightness !== "high")) return technical;

  const options: FaceOption[] = [];
  for (const face of faces) {
    if (!hasFields(face, ["region"]) || !isRegion(face.region)) return technical;
    options.push({ region: face.region });
  }
  for (const person of people) if (!isRegion(person)) return technical;
  if (local && data.source === "blank") {
    return options.length || people.length ? technical : { status: "error", reason: "empty" };
  }
  // With no suggestions or more than six, a manual point is required.
  return { status: "ready", framing, brightness, faces: options.length > 6 ? [] : options, people };
}

export async function checkPhoto(file: File, photoId: string, signal: AbortSignal, batch?: PhotoWorkers): Promise<PhotoCheck> {
  signal.throwIfAborted();
  if (!photoId || !file.size || file.size > fileByteLimit || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
    return technical;
  }
  const data = await request(file, photoId, signal, batch).catch(() => unavailable);
  signal.throwIfAborted();
  return readCheck(data, photoId);
}
