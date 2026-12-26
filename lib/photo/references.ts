import { isObservationList, maxObservationLength } from "./calibration.ts";
import { hasFields, type FrameSummary, type ReportInput } from "./context.ts";
import { photoLimit } from "./edition.ts";

// The number is a position in this submission, never a filename, face index or reusable ID.
const fields = {
  scoreLine: ["score", "line"],
  caughtLine: ["caught", "line"],
  credibilityLine: ["credibility", "line"],
  excuse: ["excuse", "title"],
  reactionLine: ["excuse", "line"],
  typeTitle: ["type", "title"],
  typeLine: ["type", "line"],
  venue: ["spot", "title"],
  alibi: ["spot", "alibi"],
  sceneLine: ["spot", "line"],
  partnerTitle: ["partner", "title"],
  partnerLine: ["partner", "line"],
} as const;
type Field = keyof typeof fields;
type ResultCard = (typeof fields)[Field][0];
export type PhotoReference = { field: Field; photo: number; detail: string };
export type PhotoSource = { photo: number; details: string[] };
type SourceRows = { title: PhotoSource[]; line: PhotoSource[]; alibi?: PhotoSource[] };
export type StorySources = {
  [Card in ResultCard]?: Card extends "spot" ? SourceRows : SourceRows & { alibi?: never };
};

const framing: Record<FrameSummary["framing"], string> = {
  portrait: "Portrait framing", square: "Square framing", landscape: "Landscape framing",
};
const brightness: Record<FrameSummary["brightness"], string> = {
  low: "Low brightness", medium: "Medium brightness", high: "High brightness",
};

export const maxDetailsPerField = 5;
const sharedFields = ["scoreLine", "caughtLine", "credibilityLine"] as const;
const sceneFields = ["excuse", "reactionLine", "venue", "alibi", "sceneLine"] as const;
export type SharedReference = PhotoReference & { field: typeof sharedFields[number] };
export type SceneReference = PhotoReference & { field: typeof sceneFields[number] };
export type CueRef = Pick<PhotoReference, "photo" | "detail">;

// Observations and writing arrive together. The parser checks each exact label after filtering.
const cueFields = {
  photo: { type: "integer", minimum: 1, maximum: photoLimit },
  detail: { type: "string", minLength: 1, maxLength: maxObservationLength },
};

function schemaFor<F extends Field>(names: readonly F[], minItems: number) {
  return {
    type: "array", minItems, maxItems: names.length * maxDetailsPerField,
    items: {
      type: "object", additionalProperties: false, required: ["field", "photo", "detail"],
      properties: { field: { type: "string", enum: names }, ...cueFields },
    },
  };
}

export const cueSchema = {
  type: "array", maxItems: maxDetailsPerField,
  items: { type: "object", additionalProperties: false, required: ["photo", "detail"], properties: cueFields },
};
export const referenceSchema = schemaFor(sharedFields, 0);
export const sceneReferenceSchema = schemaFor(sceneFields, 1);

// All references are checked against the same ordered batch, including both unselected and selected roles.
function readCue(item: Record<string, unknown>, photos: ReportInput["photos"], seen: Set<string>): CueRef {
  const { photo, detail } = item;
  if (typeof photo !== "number" || !Number.isInteger(photo) || photo < 1 ||
      photo > photoLimit || !photos[photo - 1] || typeof detail !== "string" ||
      !detail || detail.length > maxObservationLength) {
    throw new Error("Invalid reference target");
  }
  const { frame, receipt } = photos[photo - 1];
  if (detail !== framing[frame.framing] && detail !== brightness[frame.brightness] &&
      !(isObservationList(receipt.observations) && receipt.observations.includes(detail))) {
    throw new Error("Unknown photo detail");
  }
  const key = photo + ":" + detail;
  if (seen.has(key) || seen.size >= maxDetailsPerField) throw new Error("Invalid reference count");
  seen.add(key);
  return { photo, detail };
}

export function parseCueRefs(input: unknown, photos: ReportInput["photos"]): CueRef[] {
  if (!Array.isArray(input) || input.length > cueSchema.maxItems) throw new Error("Invalid role references");
  const seen = new Set<string>();
  return Array.from(input, item => {
    if (!hasFields(item, cueSchema.items.required)) throw new Error("Invalid role reference fields");
    return readCue(item, photos, seen);
  });
}

// Keep each candidate's references with its text until the browser chooses which scene to show.
function parseList<F extends Field>(
  input: unknown, photos: ReportInput["photos"], schema: ReturnType<typeof schemaFor<F>>,
) {
  if (!Array.isArray(input) || input.length < schema.minItems || input.length > schema.maxItems) {
    throw new Error("Invalid photo references");
  }
  const seen = new Map<F, Set<string>>();
  return Array.from(input, item => {
    if (!hasFields(item, schema.items.required)) throw new Error("Invalid reference fields");
    const field = schema.items.properties.field.enum.find(name => name === item.field);
    if (!field) throw new Error("Invalid reference target");
    const keys = seen.get(field) ?? new Set<string>();
    seen.set(field, keys);
    return { field, ...readCue(item, photos, keys) };
  });
}

export function parseReferences(input: unknown, photos: ReportInput["photos"]): SharedReference[] {
  return parseList(input, photos, referenceSchema);
}

export function parseSceneReferences(input: unknown, photos: ReportInput["photos"]): SceneReference[] {
  return parseList(input, photos, sceneReferenceSchema);
}

// Check explicit photo numbers against the sources for this exact field before
// grouping rows for display. Counts ("five photos") are not photo numbers.
export function checkPhotoNumbers(line: string, refs: CueRef[]) {
  const text = line.normalize("NFKC");
  const label = /\b(?:photo|image|picture)(s?)\s+#?(\d+)\b/gi;
  function requirePhoto(number: number) {
    if (!refs.some(ref => ref.photo === number)) throw new Error("Unsupported photo number");
  }
  for (const match of text.matchAll(label)) {
    const rest = text.slice(match.index + match[0].length);
    const list = /^(?:\s*(?:,\s*(?:and\b)?|and\b|&|[-\u2013\u2014])\s*#?\d+\b)+/i.exec(rest)?.[0];
    if (match[1] && !list) continue;
    let previous = Number(match[2]);
    requirePhoto(previous);
    if (!match[1] && list?.trimStart().startsWith(",")) continue;
    for (const [, part, digits] of (list ?? "").matchAll(/(\D+)(\d+)/g)) {
      const number = Number(digits);
      requirePhoto(number);
      if (/[-\u2013\u2014]/.test(part)) {
        for (let i = Math.min(previous, number) + 1; i < Math.max(previous, number); i++) requirePhoto(i);
      }
      previous = number;
    }
  }
}

function addDetail(sources: PhotoSource[], photo: number, detail: string) {
  let source = sources.find(item => item.photo === photo);
  if (!source) {
    source = { photo, details: [] };
    sources.push(source);
  }
  if (!source.details.includes(detail)) source.details.push(detail);
}

// One button per photo per row. Compare complete photo sets, independent of response order.
export function groupReferences(references: PhotoReference[]): StorySources {
  const result: StorySources = {};
  for (const { field, photo, detail } of references) {
    const [card, part] = fields[field];
    const rows: SourceRows = result[card] ??= { title: [], line: [] };
    addDetail(rows[part] ??= [], photo, detail);
  }
  for (const { title, alibi, line } of Object.values(result)) {
    const groups = new Map<string, PhotoSource[]>();
    // The first matching row keeps the buttons and receives all distinct details.
    for (const row of [title, alibi, line]) {
      if (!row?.length) continue;
      row.sort((a, b) => a.photo - b.photo);
      const key = row.map(source => source.photo).join(",");
      const first = groups.get(key);
      if (!first) {
        groups.set(key, row);
        continue;
      }
      for (const { photo, details } of row) {
        for (const detail of details) addDetail(first, photo, detail);
      }
      row.length = 0;
    }
  }
  return result;
}
