import { FaceLandmarker, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { FrameSummary } from "../photo/context";

// Only this worker is restricted. Model reads stay local and usage reports are blocked.
const localFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const request = new Request(input, init);
  if (new URL(request.url).origin !== self.location.origin || request.method !== "GET") {
    throw new TypeError("Only local asset reads are permitted.");
  }
  return localFetch(request, { redirect: "error" });
};

function brightness(image: ImageBitmap): FrameSummary["brightness"] {
  const context = new OffscreenCanvas(32, 32).getContext("2d");
  if (!context) throw new Error("Canvas unavailable.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 32, 32);
  context.drawImage(image, 0, 0, 32, 32);
  const { data } = context.getImageData(0, 0, 32, 32);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    total += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  const mean = total / (data.length / 4);
  return mean < 85 ? "low" : mean < 170 ? "medium" : "high";
}

async function summarize(file: File, face: FaceLandmarker, pose: PoseLandmarker): Promise<FrameSummary> {
  const image = await createImageBitmap(file);
  let sample: ImageBitmap | undefined;
  try {
    const { width, height } = image;
    if (!width || !height || width * height > 16_000_000 || Math.max(width, height) > 8192) {
      throw new Error("Invalid photo dimensions.");
    }
    if (Math.max(width, height) > 2048) {
      sample = await createImageBitmap(image, width >= height ? { resizeWidth: 2048 } : { resizeHeight: 2048 });
    }
    const input = sample ?? image;
    const light = brightness(input);
    const faces = face.detect(input).faceLandmarks.length;
    const result = pose.detect(input);
    try {
      return {
        faces,
        poses: result.landmarks.length,
        framing: width === height ? "square" : width > height ? "landscape" : "portrait",
        brightness: light,
      };
    } finally {
      result.close();
    }
  } finally {
    sample?.close();
    image.close();
  }
}

async function run(files: File[]) {
  // The classic WASM loaders share ModuleFactory, so initialize sequentially.
  const runtime = await FilesetResolver.forVisionTasks("/wasm");
  const face = await FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
    runningMode: "IMAGE",
    numFaces: 2,
  });
  let pose: PoseLandmarker | undefined;
  try {
    pose = await PoseLandmarker.createFromOptions(runtime, {
      baseOptions: { modelAssetPath: "/models/pose_landmarker_full.task" },
      runningMode: "IMAGE",
      numPoses: 2,
    });
    const frames: FrameSummary[] = [];
    for (const file of files) frames.push(await summarize(file, face, pose));
    return frames;
  } finally {
    pose?.close();
    face.close();
  }
}

self.onmessage = async ({ data }: MessageEvent<File[]>) => {
  try {
    self.postMessage(await run(data));
  } catch {
    self.postMessage(null);
  }
};
