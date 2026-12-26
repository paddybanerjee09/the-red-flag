import { FaceLandmarker, FilesetResolver, ObjectDetector } from "@mediapipe/tasks-vision";
import { fileByteLimit } from "../photo/edition";
import { faceDetails, frameDetails } from "./landmarks";
import { personRegion, personThreshold } from "./people";
import { fitsPhoto } from "./still";

const localHosts = ["localhost", "127.0.0.1", "[::1]"];
const assets = new Set([
  "/models/face_landmarker.task", "/models/efficientdet_lite0.tflite",
  "/wasm/vision_wasm_internal.js", "/wasm/vision_wasm_internal.wasm",
]);

// This dedicated worker is the only context with a restricted fetch. The classic
// loader runs from the same origin. Block usage reports even during model.close().
const localFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET" || url.search || !assets.has(url.pathname)) {
    throw new TypeError("Only local model assets are permitted.");
  }
  return localFetch(request, { redirect: "error", credentials: "omit" });
};

async function oriented(file: File) {
  if (!file.size || file.size > fileByteLimit || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error("Unsupported file");
  }
  const source = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = source;
    if (!fitsPhoto(width, height)) {
      throw new Error("Invalid dimensions");
    }
    const scale = Math.min(1, 2048 / Math.max(width, height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    // Use the same background as server normalization, including transparent PNGs.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const details = frameDetails(context, width, height);
    return { image: canvas.transferToImageBitmap(), details };
  } finally {
    source.close();
  }
}

async function initialize() {
  const runtime = await FilesetResolver.forVisionTasks("/wasm");
  // The two tasks share the classic WASM loader. Initialize them in sequence.
  const face = await FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
    runningMode: "IMAGE",
    numFaces: 7,
    minFaceDetectionConfidence: 0.70,
    minFacePresenceConfidence: 0.70,
    outputFaceBlendshapes: false,
  }).catch(() => undefined);
  const person = await ObjectDetector.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: "/models/efficientdet_lite0.tflite" },
    runningMode: "IMAGE",
    categoryAllowlist: ["person"],
    scoreThreshold: personThreshold,
  }).catch(() => undefined);
  return { face, person };
}

function suggestions(task: FaceLandmarker | undefined, image: ImageBitmap) {
  if (!task) return null;
  try {
    const faces = task.detect(image).faceLandmarks.map(faceDetails);
    // Never auto-select a bystander if a box was invalid.
    return faces.includes(null) ? null : faces;
  } catch {
    return null;
  }
}

function peopleInFrame(task: ObjectDetector | undefined, image: ImageBitmap) {
  if (!task) return null;
  try {
    const boxes = task.detect(image).detections.map(item => personRegion(item, image.width, image.height));
    return boxes.includes(null) ? null : boxes;
  } catch {
    return null;
  }
}

type Check = { kind: "face"; photoId: string; file: File };

const local = localHosts.includes(self.location.hostname) && self.name === "face";
const engine = local ? initialize().catch(() => undefined) : undefined;
self.onmessage = async ({ data }: MessageEvent<Check>) => {
  if (!local || data?.kind !== "face" || !data.photoId || !(data.file instanceof File)) {
    self.postMessage(null);
    return;
  }
  const { file, photoId } = data;
  try {
    const { image, details } = await oriented(file);
    try {
      const { blank, ...summary } = details;
      const tasks = await engine;
      // A decoded, non-blank image can be marked even if a model could not load.
      const faces = blank ? [] : suggestions(tasks?.face, image) ?? [];
      const people = blank ? [] : peopleInFrame(tasks?.person, image) ?? [];
      self.postMessage({ photoId, source: blank ? "blank" : "mediapipe", width: image.width,
        ...summary, faces, people });
    } finally {
      image.close();
    }
  } catch {
    self.postMessage({ photoId, source: "unavailable" });
  }
};
