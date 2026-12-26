import { hasFields, isFrameSummary, isPoint, isQuizSummary, isRegion, type PhotoSelection, type QuizSummary } from "./context.ts";
import { fileByteLimit, photoLimit } from "./edition.ts";

export { fileByteLimit };
const selectionLimit = 4096;
const manifestLimit = 8192 + photoLimit * selectionLimit;
export const uploadLimit = 4 + manifestLimit + photoLimit * fileByteLimit;

type Entry = PhotoSelection & { position: number; mime: string; size: number; digest: string };
type Manifest = { quiz: QuizSummary; photos: Entry[] };

function validEntry(value: unknown, position: number): value is Entry {
  const fields = ["position", "frame", "region", "mime", "size", "digest"];
  if (!hasFields(value, fields) && !hasFields(value, [...fields, "point"])) return false;
  const { frame, region, mime, size, digest } = value;
  return value.position === position && isFrameSummary(frame)
    && (region === null ? isPoint(value.point) : frame.faces > 0 && isRegion(region) && !Object.hasOwn(value, "point"))
    && typeof size === "number" && Number.isSafeInteger(size) && size > 0 && size <= fileByteLimit
    && typeof mime === "string" && ["image/jpeg", "image/png", "image/webp"].includes(mime)
    && typeof digest === "string" && /^[a-f0-9]{64}$/.test(digest)
    && new TextEncoder().encode(JSON.stringify(value)).length <= selectionLimit;
}

export function readManifest(data: Uint8Array): Manifest | null {
  if (!data.length || data.length > manifestLimit) return null;
  try {
    const input: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data));
    if (!hasFields(input, ["quiz", "photos"]) || !isQuizSummary(input.quiz)
      || !Array.isArray(input.photos) || !input.photos.length || input.photos.length > photoLimit) return null;
    const photos: Entry[] = [];
    const ids = new Set<string>();
    for (const entry of input.photos) {
      if (!validEntry(entry, photos.length + 1)) return null;
      const id = entry.frame.photoId.toLowerCase();
      if (ids.has(id)) return null;
      ids.add(id);
      photos.push(entry);
    }
    return { quiz: input.quiz, photos };
  } catch {
    return null;
  }
}

// A fixed-size length prefix, a closed JSON manifest and the ordered binary files.
// No file names, base64 copies, or multipart parser that could spill files to disk.
export async function makeBatch(quiz: QuizSummary, selections: PhotoSelection[], files: File[], signal?: AbortSignal) {
  if (!isQuizSummary(quiz) || files.length !== selections.length || !files.length || files.length > photoLimit) {
    throw new Error("Invalid batch");
  }
  const photos: Entry[] = [];
  const contents: Blob[] = [];
  for (const [index, file] of files.entries()) {
    signal?.throwIfAborted();
    if (!file.size || file.size > fileByteLimit) throw new Error("Invalid file size");
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      signal?.throwIfAborted();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      signal?.throwIfAborted();
      const digest = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
      contents.push(new Blob([bytes]));
      const selection = selections[index];
      if (selection.region === null ? !isPoint(selection.point) : Object.hasOwn(selection, "point")) {
        throw new Error("Invalid subject selection");
      }
      photos.push({ ...selection, position: index + 1, mime: file.type, size: file.size, digest });
    } finally {
      bytes.fill(0);
    }
  }
  const manifest = new TextEncoder().encode(JSON.stringify({ quiz, photos }));
  if (!readManifest(manifest)) throw new Error("Invalid batch manifest");
  const prefix = new ArrayBuffer(4);
  new DataView(prefix).setUint32(0, manifest.length);
  return new Blob([prefix, manifest, ...contents], { type: "application/octet-stream" });
}
