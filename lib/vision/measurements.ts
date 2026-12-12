import {
  angle, distance2D, horizontalInclination, mean, midpoint, normalize,
  ratio, toPixels, verticalInclination,
} from "./geometry.ts";
import { extremeRotation, headAngles, isVisible, sceneIssue } from "./validation.ts";
import type { Detection, Measurement, Point } from "./types.ts";

type DrawLine = (a: Point, b: Point) => number | null;

/** Emit a stable row per metric, including a reason whenever its value is unavailable. */
export function measure(d: Detection): Measurement[] {
  const rows: Measurement[] = [];
  const issue = sceneIssue(d);
  const angles = headAngles(d);
  const { width, height } = d;

  function add(
    group: Measurement["group"], id: string, label: string, unit: string,
    indices: number[], compute: (line: DrawLine, ...pixels: Point[]) => number | null,
  ) {
    const kind = group === "Posture" ? "pose" : "face";
    const landmarks = kind === "pose" ? d.pose.landmarks[0] : d.face.faceLandmarks[0];
    const lines: Measurement["lines"] = [];
    const line: DrawLine = (a, b) => {
      const start = normalize(a, width, height);
      const end = normalize(b, width, height);
      if (start && end) lines.push([start, end]);
      return distance2D(a, b);
    };

    let reason = issue;
    if (!reason && !landmarks?.length) reason = kind === "face" ? "No face" : "No pose";
    if (!reason && kind === "face" && indices.length && extremeRotation(angles)) {
      reason = "Extreme head rotation";
    }
    const pixels: Point[] = [];
    if (!reason) {
      for (const i of indices) {
        const p = landmarks[i];
        const xy = isVisible(p, kind) ? toPixels(p, width, height) : null;
        if (!xy) {
          reason = "Missing or unreliable landmark " + i;
          break;
        }
        pixels.push(xy);
      }
    }
    const value = reason ? null : compute(line, ...pixels);
    if (!Number.isFinite(value)) reason ??= "Missing output or undefined geometry";
    rows.push({
      id, label, group, unit, reason, value: reason ? null : value,
      points: reason ? [] : indices.map(index => ({ kind, person: 0, index })),
      lines: reason ? [] : lines,
    });
  }

  add("Face", "faceWidth", "Relative face width", "", [234, 454],
    (line, a, b) => ratio(line(a, b) || null, width));
  add("Face", "faceHeight", "Relative face height", "", [10, 152],
    (line, a, b) => ratio(line(a, b) || null, height));
  add("Face", "eyeSeparation", "Relative eye separation", "", [468, 473, 234, 454],
    (line, a, b, left, right) => ratio(line(a, b) || null, line(left, right)));
  add("Face", "eyeTilt", "Eye inclination", "°", [468, 473], (line, a, b) => {
    line(a, b);
    return horizontalInclination(a, b);
  });
  add("Face", "cheekAsymmetry", "Cheek asymmetry", "", [1, 234, 454], (line, nose, a, b) => {
    const left = line(nose, a), right = line(nose, b);
    if (left === null || right === null) return null;
    return ratio(Math.abs(left - right), line(a, b));
  });
  for (const axis of ["pitch", "yaw", "roll"] as const) {
    add("Face", axis, "Head " + axis, "°", [], () => angles?.[axis] ?? null);
  }

  const categories = d.face.faceBlendshapes[0]?.categories ?? [];
  function expression(id: string, label: string, anchors: number[], names: string[]) {
    add("Expression", id, label, "", anchors, (line, ...points) => {
      const scores: number[] = [];
      for (const name of names) {
        const score = categories.find(c => c.categoryName === name)?.score;
        if (score === undefined || !(score >= 0 && score <= 1)) return null;
        scores.push(score);
      }
      for (let i = 0; i < points.length; i += 2) line(points[i], points[i + 1]);
      return id === "smileAsymmetry" ? Math.abs(scores[0] - scores[1]) : mean(scores);
    });
  }
  const smile = ["mouthSmileLeft", "mouthSmileRight"];
  expression("smile", "Smile intensity", [61, 291], smile);
  expression("smileAsymmetry", "Smile asymmetry", [61, 291], smile);
  expression("browLift", "Inner brow elevation", [107, 336], ["browInnerUp"]);
  expression("squint", "Eye narrowing", [159, 145, 386, 374], ["eyeSquintLeft", "eyeSquintRight"]);
  expression("mouthOpen", "Mouth openness", [13, 14], ["jawOpen"]);

  add("Posture", "shoulderTilt", "Shoulder inclination", "°", [11, 12], (line, a, b) => {
    line(a, b);
    return horizontalInclination(a, b);
  });
  add("Posture", "torsoTilt", "Torso inclination", "°", [11, 12, 23, 24], (line, a, b, hipL, hipR) => {
    const top = midpoint(a, b), base = midpoint(hipL, hipR);
    if (!top || !base) return null;
    line(base, top);
    return verticalInclination(base, top);
  });
  for (const [side, offset] of [["Left", 0], ["Right", 1]] as const) {
    add("Posture", "elbow" + side, side + " elbow", "°", [11 + offset, 13 + offset, 15 + offset],
      (line, a, b, c) => {
        line(a, b);
        line(b, c);
        return angle(a, b, c);
      });
  }
  add("Posture", "headOffset", "Lateral head offset", "", [0, 11, 12], (line, nose, a, b) => {
    const center = midpoint(a, b);
    if (!center) return null;
    line(nose, { x: center.x, y: nose.y });
    return ratio(nose.x - center.x, line(a, b));
  });
  add("Posture", "stanceWidth", "Relative stance width", "", [27, 28, 11, 12],
    (line, a, b, left, right) => ratio(line(a, b), line(left, right)));
  return rows;
}
