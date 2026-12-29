const expressions = ["smile", "one eye closed", "raised brows", "parted lips", "both eyes closed", "lips pressed", "unknown"] as const;
export type Point = { x: number; y: number };
export type Region = { x: number; y: number; width: number; height: number };

export type FrameSummary = {
  photoId: string;
  faces: number;
  framing: "portrait" | "landscape" | "square";
  brightness: "low" | "medium" | "high";
};

// Manual points and suggested regions are mutually exclusive. Both are
// normalized to the oriented preview, with the origin at its top left.
export type PhotoSelection =
  | { frame: FrameSummary; region: Region; point?: never }
  | { frame: FrameSummary; region: null; point: Point };

export type QuizSummary = {
  name: string;
  age: number;
  gender: string;
  attraction: string;
  relationship: string;
};

// Keep the stable wire value independent of its display copy.
export function relationshipLabel(value: string) {
  return value === "Undisclosed" ? "None of your business" : value;
}

// Evidence is rebuilt from the single reply. It is never accepted as an upload credential.
export type ReportInput = { quiz: QuizSummary; photos: { frame: FrameSummary; receipt: { observations: string[] } }[] };

export const ageMessage = "Enter an age from 18 to 125.";

export function isSubjectAge(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 18 && value <= 125;
}

export function parseSubjectAge(value: string) {
  const years = /^[1-9][0-9]{1,2}$/.test(value) ? Number(value) : NaN;
  return isSubjectAge(years) ? years : null;
}

export function hasFields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

// Only the isolated historical Python comparison parses expression labels.
export function isExpression(value: unknown): value is typeof expressions[number] {
  return expressions.some(cue => cue === value);
}

export function isPoint(value: unknown): value is Point {
  return hasFields(value, ["x", "y"]) && unit(value.x) && unit(value.y);
}

function unit(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}

export function isRegion(value: unknown): value is Region {
  if (!hasFields(value, ["x", "y", "width", "height"])) return false;
  const { x, y, width, height } = value;
  return unit(x) && unit(y) && unit(width) && unit(height) && width > 0 && height > 0
    && x + width <= 1 && y + height <= 1;
}

export function isFrameSummary(value: unknown): value is FrameSummary {
  if (!hasFields(value, ["photoId", "faces", "framing", "brightness"])) return false;
  return typeof value.photoId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.photoId)
    && typeof value.faces === "number" && Number.isInteger(value.faces) && value.faces >= 0 && value.faces <= 6
    && ["portrait", "landscape", "square"].some(s => s === value.framing)
    && ["low", "medium", "high"].some(s => s === value.brightness);
}

export function isQuizSummary(value: unknown): value is QuizSummary {
  if (!hasFields(value, ["name", "age", "gender", "attraction", "relationship"])) return false;
  return isSubjectAge(value.age) && typeof value.name === "string" && value.name.length <= 60
    && value.name.trim().length > 0 && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value.name)
    && ["Male", "Female", "Both", "Other"].some(s => s === value.attraction)
    && ["Male", "Female", "Other"].some(s => s === value.gender)
    && ["Self", "Partner", "Spouse", "Ex", "Talking Stage/Situationship", "Undisclosed", "A friend"]
      .some(s => s === value.relationship);
}
