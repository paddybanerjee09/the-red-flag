import { isPoint, type PhotoSelection, type Point } from "../photo/context.ts";
import type { PhotoCheck } from "./client.ts";
import { contains } from "./people.ts";

type Ready = Extract<PhotoCheck, { status: "ready" }>;

function faceCentre(check: Ready, index: number) {
  const { x, y, width, height } = check.faces[index].region;
  return { x: x + width / 2, y: y + height / 2 };
}

// A lone face can be one member of a group. Only omit the position when
// the person check finds no additional subject.
function singleSubject(check: Ready) {
  if (check.faces.length !== 1 || check.people.length > 1) return false;
  return !check.people.length || contains(check.people[0], faceCentre(check, 0));
}

export type ReviewPhoto = {
  id: string;
  file: File;
  check?: PhotoCheck;
  selected: number | null;
  manual?: Point;
  problem?: "selection" | "rejected" | "png-too-large" | "unavailable";
};

function newPhotoId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Local HTTP previews can lack randomUUID even when getRandomValues is present.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

export function reviewFiles(files: File[], previous: ReviewPhoto[] = []): ReviewPhoto[] {
  // Only the original File object can retain a check. Filenames and bytes are not identities.
  const remaining = [...previous];
  return files.map(file => {
    const index = remaining.findIndex(item => item.file === file);
    if (index !== -1) return remaining.splice(index, 1)[0];
    return { id: newPhotoId(), file, selected: null };
  });
}

export function targetChanged(previous: ReviewPhoto, next: ReviewPhoto) {
  if (previous.manual) {
    return previous.check?.status !== "ready" || next.check?.status !== "ready" ||
      previous.check.faces.length !== next.check.faces.length ||
      previous.check.framing !== next.check.framing || previous.check.brightness !== next.check.brightness ||
      !next.manual || next.manual.x !== previous.manual.x || next.manual.y !== previous.manual.y;
  }
  if (previous.selected === null || previous.check?.status !== "ready") return false;
  if (next.selected !== previous.selected || next.check?.status !== "ready") return true;
  const oldBox = previous.check.faces[previous.selected]?.region;
  const newBox = next.check.faces[next.selected]?.region;
  return !oldBox || !newBox || previous.check.faces.length !== next.check.faces.length ||
    singleSubject(previous.check) !== singleSubject(next.check) ||
    oldBox.x !== newBox.x || oldBox.y !== newBox.y || oldBox.width !== newBox.width || oldBox.height !== newBox.height;
}

export function checkedPhoto(photo: ReviewPhoto, check: PhotoCheck): ReviewPhoto {
  const next: ReviewPhoto = { id: photo.id, file: photo.file, check, selected: null };
  if (check.status !== "ready") return next;
  if (photo.manual) {
    next.manual = photo.manual;
  } else if (photo.selected !== null) {
    // A different set on retry might mean a different person, even with only one result.
    next.selected = photo.selected;
    if (targetChanged(photo, next)) next.selected = null;
  } else if (singleSubject(check)) {
    next.selected = 0;
  }
  return next;
}

export function selectionFor(photo: ReviewPhoto): PhotoSelection | null {
  const { check, selected, manual } = photo;
  if (photo.problem || check?.status !== "ready") return null;
  const frame = {
    photoId: photo.id, faces: check.faces.length, framing: check.framing, brightness: check.brightness,
  };
  if (manual !== undefined) {
    // A suggestion can miss the intended person. A deliberate point on the
    // reviewed frame takes precedence, including when neither detector matched.
    return selected === null && isPoint(manual) ? { frame, region: null, point: manual } : null;
  }
  if (selected === null || !check.faces[selected]) return null;
  // A numbered selection in a mixed group still needs a locator. Preserve the
  // real suggestion count and keep every person box out of the upload.
  if (check.faces.length === 1 && !singleSubject(check)) {
    return { frame, region: null, point: faceCentre(check, selected) };
  }
  return { frame, region: check.faces[selected].region };
}
