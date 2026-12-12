export const layerNames = {
  mesh: "Face mesh",
  contours: "Contours",
  facePoints: "Face points",
  faceIndices: "Face indices",
  iris: "Irises",
  skeleton: "Skeleton",
  posePoints: "Body points",
  poseIndices: "Body indices",
  lines: "Measure lines",
  photo: "Photograph",
};

export type Layers = Record<keyof typeof layerNames, boolean>;
export const defaults: Layers = {
  mesh: true, contours: true, facePoints: false, faceIndices: false, iris: true,
  skeleton: true, posePoints: true, poseIndices: false, lines: true, photo: true,
};
