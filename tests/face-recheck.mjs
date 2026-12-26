// Evaluation-only comparisons. The local demo no longer starts Python.
import { hasFields, isRegion } from "../lib/photo/context.ts";
import { execFile } from "node:child_process";
import { budgetMs, isObservation, runFaceWorker, timeoutError } from "../lib/photo/face-worker.mjs";
export { detectBatch, maxBatchBytes } from "../lib/photo/face-worker.mjs";

function overlap(a, b) {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  const intersection = Math.max(0, w) * Math.max(0, h);
  return intersection / (a.width * a.height + b.width * b.height - intersection);
}

const usable = (face, width) => face.featuresVisible && face.region.width * width >= 96;

// Recheck geometry first, including small or unusable bystanders in the total.
// An ambiguous match cannot become unique by filtering on face quality.
export function comparePhoto({ browser, selected }, server) {
  // Historical fixtures include cues. Current browser suggestions carry only a rectangle.
  const suggestions = hasFields(browser, ["width", "framing", "brightness", "faces"]) &&
    isObservation({ ...browser, faces: [] }) && Array.isArray(browser.faces) && browser.faces.length <= 7 &&
    browser.faces.every(face => hasFields(face, ["region"]) && isRegion(face.region));
  if ((!suggestions && !isObservation(browser)) || !isObservation(server)) return { issue: "invalid" };
  if (server.faces.length !== browser.faces.length) return { issue: "count" };
  if (server.faces.length === 0) return { issue: "no-face" };
  if (server.faces.length > 6) return { issue: "overflow" };
  if (!Number.isInteger(selected) || !browser.faces[selected]) return { issue: "selection" };
  const target = browser.faces[selected];
  const matches = server.faces.map(face => ({ face, iou: overlap(target.region, face.region) }))
    .filter(match => match.iou >= 0.5);
  if (matches.length !== 1) return { issue: "selection" };
  const { face, iou } = matches[0];
  if (!usable(face, server.width) || (!suggestions && !usable(target, browser.width))) return { issue: "quality" };
  return {
    iou,
    cues: {
      framing: server.framing,
      brightness: server.brightness,
      expression: target.expression === face.expression ? face.expression : "unknown",
    },
  };
}

export async function recheckBatch(python, pngs, selections, launch = execFile, finalCheck) {
  if (pngs.length !== selections.length) throw Error("Invalid comparison batch.");
  const { observations, start } = await runFaceWorker(python, pngs, launch, finalCheck);
  if (!observations.every(isObservation)) throw Error("Invalid face process response.");
  const checks = selections.map((selection, i) => comparePhoto(selection, observations[i]));
  const elapsed = performance.now() - start;
  if (elapsed >= budgetMs) throw timeoutError();
  // Any rejected check withholds all cues. This diagnostic only reports where it failed.
  const failed = checks.findIndex(check => check.issue);
  if (failed !== -1) return { elapsed, photo: failed + 1, issue: checks[failed].issue };
  return { elapsed, checks };
}
