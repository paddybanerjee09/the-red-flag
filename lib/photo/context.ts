import { months } from "../zodiac.ts";

export type FrameSummary = {
  faces: number;
  poses: number;
  framing: "portrait" | "landscape" | "square";
  brightness: "low" | "medium" | "high";
};

export type QuizSummary = {
  ageGroup: string;
  sign: string;
  gender: string;
  attraction: string;
  relationship: string;
};

export type PhotoReceipt = { observations: string[]; proof: string };
export type ReportInput = { quiz: QuizSummary; photos: { frame: FrameSummary; receipt: PhotoReceipt }[] };

export function ageGroup(age: number) {
  return age < 18 ? "under 18" : age < 25 ? "18-24" : age < 35 ? "25-34" :
    age < 45 ? "35-44" : age < 55 ? "45-54" : "55+";
}

export function hasFields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

export function isFrameSummary(value: unknown): value is FrameSummary {
  if (!hasFields(value, ["faces", "poses", "framing", "brightness"])) return false;
  return [0, 1, 2].some(n => n === value.faces) && [0, 1, 2].some(n => n === value.poses)
    && ["portrait", "landscape", "square"].some(s => s === value.framing)
    && ["low", "medium", "high"].some(s => s === value.brightness);
}

export function isQuizSummary(value: unknown): value is QuizSummary {
  if (!hasFields(value, ["ageGroup", "sign", "gender", "attraction", "relationship"])) return false;
  return [1, 18, 25, 35, 45, 55].some(n => ageGroup(n) === value.ageGroup)
    && months.some(month => month.sign === value.sign)
    && ["Male", "Female", "Other"].some(s => s === value.gender)
    && ["Male", "Female", "Both", "Other"].some(s => s === value.attraction)
    && ["Self", "Partner", "Spouse", "Ex", "Talking Stage/Situationship", "Undisclosed", "A friend"]
      .some(s => s === value.relationship);
}
