import type { FrameSummary, Point, Region } from "../photo/context.ts";

// The worker has already flattened transparency onto white.
export function uniformColor(data: Uint8ClampedArray) {
  for (let i = 4; i < data.length; i += 4) {
    if (data[i] !== data[0] || data[i + 1] !== data[1] || data[i + 2] !== data[2]) return false;
  }
  return true;
}

// Use the dimensions before resampling. The shorter side may round up to a square.
export function frameDetails(frame: OffscreenCanvasRenderingContext2D, width: number, height: number)
  : Pick<FrameSummary, "framing" | "brightness"> & { blank: boolean } {
  const context = new OffscreenCanvas(32, 32).getContext("2d");
  if (!context) throw new Error("Canvas unavailable.");
  context.drawImage(frame.canvas, 0, 0, 32, 32);
  const { data } = context.getImageData(0, 0, 32, 32);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    total += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  const mean = total / (data.length / 4);
  // A distant or dim subject may disappear in the brightness sample.
  // Only read the full analysis bitmap if the sample is a single colour.
  const blank = uniformColor(data) &&
    uniformColor(frame.getImageData(0, 0, frame.canvas.width, frame.canvas.height).data);
  return {
    blank,
    framing: width === height ? "square" : width > height ? "landscape" : "portrait",
    brightness: mean < 85 ? "low" : mean < 170 ? "medium" : "high",
  };
}

// MediaPipe's base mesh contours. The optional iris extension does not affect the box.
const oval = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
  152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

// The oval is a suggestion only. Neither a partial face nor a small box blocks review.
export function faceDetails(points: readonly Point[]): { region: Region } | null {
  if (!Array.isArray(points) || points.length < 468) return null;
  let x = 1, y = 1, right = 0, bottom = 0;
  for (const index of oval) {
    const point = points[index];
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
    x = Math.min(x, point.x);
    y = Math.min(y, point.y);
    right = Math.max(right, point.x);
    bottom = Math.max(bottom, point.y);
  }
  x = Math.max(0, x);
  y = Math.max(0, y);
  right = Math.min(1, right);
  bottom = Math.min(1, bottom);
  if (right <= x || bottom <= y) return null;
  return { region: { x, y, width: right - x, height: bottom - y } };
}
