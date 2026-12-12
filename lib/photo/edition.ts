import type { PhotoCard } from "./calibration.ts";

export type PhotoEdition = {
  source: "vision";
  observations: string[];
  cards: PhotoCard[];
};
export const rejection = "This image could not be processed. Choose another still JPG, PNG or WebP.";
