import type { PhotoCard } from "./calibration.ts";

export type PhotoEdition = {
  source: "vision";
  observations: string[];
  cards: PhotoCard[];
};

export const photoLimit = 5;
export type PhotoResult = [PhotoEdition, ...PhotoEdition[]];

export function isPhotoEdition(value: unknown): value is PhotoEdition {
  if (!value || typeof value !== "object") return false;
  const { source, observations, cards } = value as Partial<PhotoEdition>;
  return source === "vision" && Array.isArray(observations)
    && observations.every(item => typeof item === "string")
    && Array.isArray(cards) && cards.length > 0
    && cards.every(card => typeof card?.title === "string" && card.title.trim()
      && typeof card.detail === "string" && card.detail.trim()
      && (card.score === undefined || (Number.isFinite(card.score) && card.score >= 0 && card.score <= 100)));
}

export function isPhotoResult(value: unknown): value is PhotoResult {
  return Array.isArray(value) && value.length > 0 && value.length <= photoLimit && value.every(isPhotoEdition);
}

export const rejection = "This image could not be processed. Choose another still JPG, PNG or WebP.";
