import { preparePhoto } from "../app/portrait";
import { type Point } from "../lib/photo/context";
import { PhotoWorkers, checkPhoto } from "../lib/vision/client";
import { reviewFiles, checkedPhoto, selectionFor } from "../lib/vision/review";

// This bundle is only loaded by the offline evaluator's isolated browser.
const workers = new PhotoWorkers("evaluation");
async function inspect({ data, ext, point }: { data: string; ext: string; point?: Point }) {
  const file = await preparePhoto(new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], "still" + ext));
  if (!file) return { error: "invalid still" };
  const [row] = reviewFiles([file]);
  const check = await checkPhoto(file, row.id, AbortSignal.timeout(30_000), workers);
  if (check.status !== "ready") return { error: check.reason };
  const reviewed = checkedPhoto(row, check);
  const selection = selectionFor(point ? { ...reviewed, manual: point, selected: null } : reviewed);
  const encoded = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  return { selection, encoded, mime: file.type };
}
Object.assign(window, { inspect });
