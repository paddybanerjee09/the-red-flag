import type { PhotoCard } from "./photo/calibration.ts";
import { isPhotoResult, type PhotoEdition } from "./photo/edition.ts";

export type Slide = PhotoCard & {
  kind: "photo" | "receipt";
  edition: "Photo edition";
  photoNumber: number;
  lines?: string[];
};

export function buildWrapped(photos: readonly PhotoEdition[]): Slide[] {
  if (!isPhotoResult(photos)) throw new Error("Completed photo analysis required");

  const slides: Slide[] = [];
  for (const [i, photo] of photos.entries()) {
    const photoNumber = i + 1;
    for (const { title, detail, score } of photo.cards) {
      slides.push({ kind: "photo", edition: "Photo edition", photoNumber, title, detail, score });
    }

    // Keep the full set of visible details legible even on a short screen.
    for (let start = 0; start < photo.observations.length; start += 5) {
      const lines = photo.observations.slice(start, start + 5);
      const end = start + lines.length;
      slides.push({
        kind: "receipt", edition: "Photo edition", photoNumber, title: "In the frame", lines,
        detail: photo.observations.length > 5
          ? `Observations ${start + 1}–${end} of ${photo.observations.length}`
          : "Visual observations",
      });
    }
  }
  return slides;
}

export function points(slide: Slide) {
  return slide.score === undefined ? "" : slide.score + " / 100 photo style points";
}

export function posters(slides: readonly Slide[]) {
  return slides.filter(slide => slide.kind === "photo").map(slide => ({
    edition: slide.edition,
    title: slide.title,
    metric: `Photo ${slide.photoNumber}`,
    caption: points(slide) || "In the frame",
    note: "Photo styling • Visual observations",
  }));
}
