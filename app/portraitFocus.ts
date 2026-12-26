import type { PhotoSelection, Point } from "../lib/photo/context";

// Only successful results update the local crop. File identity keeps a canceled
// edit from changing the previous report and releases the point with the file.
const positions = new WeakMap<File, Readonly<Point>>();

export function rememberFocus(file: File, selection: PhotoSelection) {
  const { region, point } = selection;
  positions.set(file, region
    ? { x: region.x + region.width / 2, y: region.y + region.height / 2 }
    : { x: point.x, y: point.y });
}

export function portraitFocus(file: File) {
  return positions.get(file);
}
