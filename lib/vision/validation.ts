import type { Detection, Landmark, Point } from "./types.ts";

export function inFrame(p: Point | undefined): p is Point {
  return !!p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
}

export function isVisible(p: Landmark | undefined, kind: "pose" | "face") {
  if (!p || !inFrame(p)) return false;
  const reliable = (score?: number) => score !== undefined && score >= 0.5 && score <= 1;
  // The face model does not emit visibility. Tasks Vision fills it with zero.
  return (kind === "face" || reliable(p.visibility)) &&
    (p.presence === undefined || reliable(p.presence));
}

/** Reject ambiguous input without pairing people across two independent models. */
export function sceneIssue(d: Detection) {
  if (d.face.faceLandmarks.length > 1 || d.pose.landmarks.length > 1) return "Multiple people";
  if (![d.width, d.height].every(n => Number.isFinite(n) && n > 0)) return "Invalid image size";
  if (d.brightness !== null && !(d.brightness >= 20 && d.brightness <= 245)) {
    return "Extreme lighting";
  }
}

/** Column-major canonical-to-camera transform. Extract Rz(roll) Ry(yaw) Rx(pitch). */
export function headAngles(d: Detection) {
  const matrix = d.face.facialTransformationMatrixes[0];
  if (matrix?.columns !== 4 || matrix.rows !== 4) return null;
  const m = matrix.data;
  if (m.length !== 16 || !m.every(Number.isFinite)) return null;

  // A rotation has three orthogonal, right-handed unit columns after removing scale.
  const column = (i: number) => {
    const length = Math.hypot(m[i], m[i + 1], m[i + 2]);
    if (!length || !Number.isFinite(length)) return null;
    return [m[i] / length, m[i + 1] / length, m[i + 2] / length];
  };
  const x = column(0), y = column(4), z = column(8);
  if (!x || !y || !z) return null;
  const determinant = x[0] * (y[1] * z[2] - y[2] * z[1])
    - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]);
  if (determinant < 0.999) return null;

  const horizontal = Math.hypot(x[0], x[1]);
  const degrees = (a: number, b: number) => Math.atan2(a, b) * 180 / Math.PI;
  return {
    pitch: horizontal < 1e-6 ? null : degrees(y[2], z[2]),
    yaw: degrees(-x[2], horizontal),
    roll: horizontal < 1e-6 ? null : degrees(x[1], x[0]),
  };
}

export function extremeRotation(angles: ReturnType<typeof headAngles>) {
  return !!angles && (Math.abs(angles.yaw) > 40 ||
    (angles.pitch !== null && Math.abs(angles.pitch) > 40));
}

export function validate(d: Detection): string[] {
  const warnings: string[] = [];
  const faces = d.face.faceLandmarks;
  const poses = d.pose.landmarks;
  if (!faces.length) warnings.push("No face detected.");
  if (!poses.length) warnings.push("No pose detected.");
  if (faces.length > 1) warnings.push("Multiple faces detected. Measurements excluded.");
  if (poses.length > 1) warnings.push("Multiple poses detected. Measurements excluded.");
  const issue = sceneIssue(d);
  if (issue && issue !== "Multiple people") warnings.push(issue + ". Measurements excluded.");
  if (faces.length === 1) {
    const angles = headAngles(d);
    if (!angles) warnings.push("Head rotation unavailable.");
    if (extremeRotation(angles)) warnings.push("Extreme head rotation. Face and expression estimates limited.");
    if (faces[0].some(p => !inFrame(p))) warnings.push("Face may be cropped.");
  }
  if (poses.length === 1) {
    const joints = [0, 11, 12, 13, 14, 15, 16, 23, 24, 27, 28].map(i => poses[0][i]);
    if (joints.some(p => p && !inFrame(p))) warnings.push("Body may be cropped.");
    if (joints.some(p => !isVisible(p, "pose"))) warnings.push("Some body landmarks are missing or unreliable.");
  }
  return warnings;
}
