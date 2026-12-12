import { median } from "./geometry.ts";
import type { Measurement } from "./types.ts";

const periods: Record<string, number> = {
  eyeTilt: 180, shoulderTilt: 180, torsoTilt: 360, pitch: 360, roll: 360,
};

// Unwrap at the largest gap so samples near opposite ends of an angle range
// stay adjacent. A tie with no unique shortest arc has no preferred midpoint.
function angularMedian(values: number[], period: number) {
  if (values.length < 2) return median(values);
  const sorted = [...values].sort((a, b) => a - b);
  const gaps = sorted.map((v, i) => (sorted[i + 1] ?? sorted[0] + period) - v);
  const gap = Math.max(...gaps);
  const cut = gaps.indexOf(gap);
  if (cut !== gaps.lastIndexOf(gap)) return null;
  const center = median(sorted.map((v, i) => i <= cut ? v + period : v));
  return center === null ? null : (center + 1.5 * period) % period - period / 2;
}

/** Each input is one photograph's complete measurement set, including null rows. */
export function aggregate(rows: Measurement[][]): Record<string, { median: number | null; count: number }> {
  const groups = new Map<string, number[]>();
  for (const photo of rows) {
    for (const { id, value } of photo) {
      const samples = groups.get(id) ?? [];
      if (value !== null && Number.isFinite(value)) samples.push(value);
      groups.set(id, samples);
    }
  }
  return Object.fromEntries([...groups].map(([id, samples]) => [id, {
    median: periods[id] ? angularMedian(samples, periods[id]) : median(samples),
    count: samples.length,
  }]));
}
