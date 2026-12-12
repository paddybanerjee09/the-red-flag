import { FaceLandmarker, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { MAX_PEOPLE, type Connections } from "./types";

// Called only inside the dedicated worker. The classic WASM loaders share
// ModuleFactory, so create the two tasks in sequence.
export async function initialize() {
  const start = performance.now();
  const runtime = await FilesetResolver.forVisionTasks("/wasm");
  const face = await FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
    runningMode: "IMAGE",
    numFaces: MAX_PEOPLE,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  });
  try {
    const pose = await PoseLandmarker.createFromOptions(runtime, {
      baseOptions: { modelAssetPath: "/models/pose_landmarker_full.task" },
      runningMode: "IMAGE",
      numPoses: MAX_PEOPLE,
    });
    return { face, pose, load: performance.now() - start };
  } catch (error) {
    face.close();
    throw error;
  }
}

export const connections: Connections = {
  mesh: FaceLandmarker.FACE_LANDMARKS_TESSELATION,
  contours: FaceLandmarker.FACE_LANDMARKS_CONTOURS,
  iris: [...FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS, ...FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS],
  skeleton: PoseLandmarker.POSE_CONNECTIONS,
};
