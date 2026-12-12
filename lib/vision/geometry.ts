import type { Landmark, Point } from "./types.ts";

const finite = (value: number) => Number.isFinite(value) ? value : null;
const degrees = (radians: number) => radians * 180 / Math.PI;

function point(x: number, y: number): Point | null {
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

export function ratio(numerator: number | null, denominator: number | null) {
  if (numerator === null || !denominator || !Number.isFinite(denominator)) return null;
  return finite(numerator / denominator);
}

export function vector(a: Point, b: Point) {
  return point(b.x - a.x, b.y - a.y);
}

export function midpoint(a: Point, b: Point) {
  return point(a.x / 2 + b.x / 2, a.y / 2 + b.y / 2);
}

export function distance2D(a: Point, b: Point) {
  return finite(Math.hypot(b.x - a.x, b.y - a.y));
}

/** Both points must share one Cartesian frame and unit, e.g. one pose's world landmarks. */
export function distance3D(a: Landmark, b: Landmark) {
  return finite(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
}

/** Interior angle ABC in degrees. Subtracting directions avoids overflowing dot products. */
export function angle(a: Point, b: Point, c: Point) {
  const u = vector(b, a);
  const v = vector(b, c);
  if (!u || !v || !(u.x || u.y) || !(v.x || v.y)) return null;
  const turn = Math.abs(degrees(Math.atan2(u.y, u.x) - Math.atan2(v.y, v.x)));
  return Math.min(turn, 360 - turn);
}

/** Signed clockwise line tilt in image coordinates, independent of endpoint order. */
export function horizontalInclination(a: Point, b: Point) {
  const v = vector(a, b);
  if (!v || !(v.x || v.y)) return null;
  return (degrees(Math.atan2(v.y, v.x)) + 270) % 180 - 90;
}

/** Clockwise angle of a directed segment from screen up. */
export function verticalInclination(a: Point, b: Point) {
  const v = vector(a, b);
  if (!v || !(v.x || v.y)) return null;
  return degrees(Math.atan2(v.x, -v.y));
}

function validSize(width: number, height: number) {
  return width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height);
}

export function normalize(p: Point, width: number, height: number) {
  return validSize(width, height) ? point(p.x / width, p.y / height) : null;
}

/** Restore equal units on both axes before geometry on non-square photographs. */
export function toPixels(p: Point, width: number, height: number) {
  return validSize(width, height) ? point(p.x * width, p.y * height) : null;
}

export function correctRotation(p: Point, origin: Point, clockwiseDegrees: number) {
  const v = vector(origin, p);
  if (!v) return null;
  const r = clockwiseDegrees * Math.PI / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return point(origin.x + v.x * cos + v.y * sin, origin.y - v.x * sin + v.y * cos);
}

export function mean(values: readonly number[]) {
  return ratio(values.reduce((sum, value) => sum + value, 0), values.length);
}

export function median(values: readonly number[]) {
  if (!values.length || !values.every(Number.isFinite)) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : sorted[mid - 1] / 2 + sorted[mid] / 2;
}

/** Population deviation of the observed set. */
export function standardDeviation(values: readonly number[]) {
  const center = mean(values);
  if (center === null) return null;
  const variance = mean(values.map(value => (value - center) ** 2));
  return variance === null ? null : Math.sqrt(variance);
}

export function weightedAverage(values: readonly number[], weights: readonly number[]) {
  if (values.length !== weights.length || weights.some(weight => weight < 0)) return null;
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return ratio(values.reduce((sum, value, i) => sum + value * weights[i], 0), total);
}
