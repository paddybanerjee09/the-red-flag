import type { PhotoCard } from "./calibration.ts";

export const demos = [
  { id: "studio", label: "Studio session", alt: "Red track jacket and sunglasses against a blue backdrop" },
  { id: "sunday", label: "Sunday plans", alt: "Orange cat asleep on an open book beside daisies" },
] as const;
export type DemoId = typeof demos[number]["id"];
export type PhotoEdition = {
  source: "vision" | "reviewed";
  observations: string[];
  cards: PhotoCard[];
};
export const rejection = "This image could not be processed. Choose another still JPG, PNG or WebP.";
