import type { FaceLandmarkerResult, PoseLandmarkerResult } from "@mediapipe/tasks-vision";

export const MAX_PHOTOS = 5;
export const MAX_PEOPLE = 2;

export type Point = { x: number; y: number };
export type Landmark = Point & { z: number; visibility?: number; presence?: number };
export type Reference = { kind: "face" | "pose"; person: number; index: number };

export type Measurement = {
  id: string;
  label: string;
  group: "Face" | "Expression" | "Posture";
  value: number | null;
  unit: string;
  points: Reference[];
  /** Endpoints in normalized image coordinates, including derived midpoints. */
  lines: [Point, Point][];
  reason?: string;
};

export type Detection = {
  width: number;
  height: number;
  brightness: number | null;
  face: FaceLandmarkerResult;
  pose: Pick<PoseLandmarkerResult, "landmarks" | "worldLandmarks">;
};

export type Connections = Record<"mesh" | "contours" | "iris" | "skeleton", { start: number; end: number }[]>;
export type Analysis = Detection & {
  timings: { load: number; face: number; pose: number; total: number };
  measurements: Measurement[];
  warnings: string[];
  connections: Connections;
};
