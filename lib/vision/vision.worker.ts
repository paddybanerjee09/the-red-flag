import { connections, initialize } from "./initialize";
import { measure } from "./measurements";
import { validate } from "./validation";
import type { Reply } from "./protocol";
import type { Detection } from "./types";

// Tasks Vision also tries to send usage metrics. Restrict this worker (and
// only this worker) to local asset reads, including during model shutdown.
const localFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const request = new Request(input, init);
  if (new URL(request.url).origin !== self.location.origin || request.method !== "GET") {
    throw new TypeError("Vision worker accepts only local asset reads.");
  }
  return localFetch(request, { redirect: "error" });
};

const reply = (message: Reply) => self.postMessage(message);
let models: Awaited<ReturnType<typeof initialize>> | undefined;

function brightness(image: ImageBitmap) {
  const context = new OffscreenCanvas(32, 32).getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0, 32, 32);
  const { data } = context.getImageData(0, 0, 32, 32);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  return sum / (data.length / 4);
}

// The client dispatches one file at a time. No decoded images wait in a queue.
self.onmessage = async ({ data: file }: MessageEvent<File>) => {
  const start = performance.now();
  let image: ImageBitmap | undefined;
  let sample: ImageBitmap | undefined;
  let stage: "decode" | "initialize" | "inference" = "decode";
  try {
    image = await createImageBitmap(file);
    const { width, height } = image;
    // Bound texture size while retaining original pixels for the viewer and geometry.
    if (Math.max(width, height) > 2048) {
      sample = await createImageBitmap(image, width >= height ? { resizeWidth: 2048 } : { resizeHeight: 2048 });
    }
    const input = sample ?? image;
    const light = brightness(input);
    stage = "initialize";
    if (!models) {
      models = await initialize();
      reply({ type: "ready", connections });
    }
    stage = "inference";
    const faceStart = performance.now();
    const face = models.face.detect(input);
    const poseStart = performance.now();
    const pose = models.pose.detect(input);
    const finish = performance.now();
    try {
      const detection: Detection = {
        width, height, brightness: light, face,
        pose: { landmarks: pose.landmarks, worldLandmarks: pose.worldLandmarks },
      };
      reply({
        type: "complete",
        result: {
          ...detection,
          measurements: measure(detection),
          warnings: validate(detection),
          timings: {
            load: models.load,
            face: poseStart - faceStart,
            pose: finish - poseStart,
            total: performance.now() - start,
          },
        },
      });
    } finally {
      pose.close();
    }
  } catch {
    const messages = {
      decode: "Couldn’t decode this image. Try an intact JPEG, PNG or WebP.",
      initialize: "Couldn’t load the local models. Check /models, /wasm and WebGL support, then retry.",
      inference: "Detection failed on this photograph. Retry or replace it.",
    };
    reply({ type: "error", message: messages[stage], fatal: stage === "initialize" });
  } finally {
    sample?.close();
    image?.close();
  }
};
