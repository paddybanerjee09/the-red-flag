import type { Detection } from "@mediapipe/tasks-vision";
import type { Point, Region } from "../photo/context.ts";

export const personThreshold = 0.50;

// Detection boxes use pixels on the upright analysis bitmap. Clip them to the
// same edges as the preview and discard scores and other model output here.
export function personRegion(detection: Pick<Detection, "categories" | "boundingBox">,
  width: number, height: number): Region | null {
  const box = detection.boundingBox;
  if (!box || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 ||
    !detection.categories.some(({ categoryName, score }) =>
      categoryName === "person" && Number.isFinite(score) && score >= personThreshold && score <= 1)) return null;

  const { originX, originY } = box;
  if (![originX, originY, box.width, box.height].every(Number.isFinite)) return null;
  const x = Math.max(0, originX / width);
  const y = Math.max(0, originY / height);
  const right = Math.min(1, (originX + box.width) / width);
  const bottom = Math.min(1, (originY + box.height) / height);
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
}

export function contains(box: Region, point: Point) {
  return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
}
