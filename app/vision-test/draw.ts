import type { Analysis, Measurement, Point, Reference } from "../../lib/vision/types";
import type { Layers } from "./layers";

type Size = { width: number; height: number };
type View = Point & { zoom: number };
export type Hit = Point & { ref: Reference };

const mint = "#56f5b2";
const lime = "#e5fa45";
const red = "#ff3b4e";
export const fit: View = { x: 0.5, y: 0.5, zoom: 1 };
export const maxZoom = 32;

// Keep the centre in image coordinates so resizing preserves the point of interest.
function frame(size: Size, image: Size, view: View) {
  const scale = Math.min(size.width / image.width, size.height / image.height) * view.zoom;
  const width = image.width * scale;
  const height = image.height * scale;
  return {
    width, height,
    x: size.width / 2 - view.x * width,
    y: size.height / 2 - view.y * height,
  };
}

// A drag, a wheel zoom and a two-finger pinch all move the image point under
// 'from' to 'to'. Each pointer position is relative to the canvas in CSS pixels.
export function move(size: Size, image: Size, view: View, factor: number, from: Point, to: Point): View {
  const old = frame(size, image, view);
  if (!old.width || !old.height) return view;
  const zoom = Math.min(maxZoom, Math.max(1, view.zoom * factor));
  if (zoom === 1 && factor < 1) return fit;
  const scale = zoom / view.zoom;
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  return {
    zoom,
    x: clamp((from.x - old.x - (to.x - size.width / 2) / scale) / old.width),
    y: clamp((from.y - old.y - (to.y - size.height / 2) / scale) / old.height),
  };
}

export function draw(
  canvas: HTMLCanvasElement, size: Size & { dpr: number }, view: View,
  photo: HTMLImageElement | null, result: Analysis, layers: Layers,
  selected: Reference[], measurement?: Measurement,
): Hit[] {
  const ctx = canvas.getContext("2d");
  if (!ctx || !size.width || !size.height) return [];
  const width = Math.round(size.width * size.dpr);
  const height = Math.round(size.height * size.dpr);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  ctx.setTransform(width / size.width, 0, 0, height / size.height, 0, 0);
  ctx.clearRect(0, 0, size.width, size.height);

  // The photograph, every overlay and the hit targets share one projection.
  const box = frame(size, result, view);
  const project = (p: Point) => ({ x: box.x + p.x * box.width, y: box.y + p.y * box.height });
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  if (layers.photo && photo?.naturalWidth) ctx.drawImage(photo, box.x, box.y, box.width, box.height);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.font = "bold 11px monospace";

  const hits: Hit[] = [];
  const line = (a: Point, b: Point) => {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  };
  const stroke = (color: string, thickness: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  };
  const mark = (p: Point, color: string, radius: number, outline = "#101010") => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    stroke(outline, 1.3);
  };

  const drawPerson = (points: Point[], kind: Reference["kind"], person: number) => {
    const coords = points.map(project);
    const visible = new Set<number>();
    const connect = (layer: keyof Analysis["connections"], color: string, thickness: number) => {
      if (!layers[layer]) return;
      ctx.beginPath();
      for (const { start, end } of result.connections[layer]) {
        if (!coords[start] || !coords[end]) continue;
        line(coords[start], coords[end]);
        visible.add(start);
        visible.add(end);
      }
      if (layer !== "mesh") stroke("#10101099", thickness + 1.8);
      stroke(color, thickness);
    };
    const face = kind === "face";
    if (face) {
      connect("mesh", "#56f5b29c", 0.65);
      connect("contours", mint, 1.4);
      connect("iris", mint, 1.6);
    } else {
      connect("skeleton", lime, 2.5);
    }
    const color = face ? mint : lime;
    const indices = face ? layers.faceIndices : layers.poseIndices;
    coords.forEach((p, index) => {
      if (p.x < 0 || p.x > size.width || p.y < 0 || p.y > size.height) return;
      const { x, y } = points[index];
      if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
      const dot = face ? (index >= 468 ? layers.iris : layers.facePoints) : layers.posePoints;
      if (dot) mark(p, color, face ? 2 : 4);
      if (indices) {
        ctx.strokeStyle = "#090909";
        ctx.lineWidth = 3;
        ctx.fillStyle = color;
        ctx.strokeText(String(index), p.x + 4, p.y - 4);
        ctx.fillText(String(index), p.x + 4, p.y - 4);
      }
      if (dot || indices || visible.has(index)) hits.push({ ...p, ref: { kind, person, index } });
    });
  };

  result.face.faceLandmarks.forEach((points, index) => drawPerson(points, "face", index));
  result.pose.landmarks.forEach((points, index) => drawPerson(points, "pose", index));
  const locate = ({ kind, person, index }: Reference) =>
    (kind === "face" ? result.face.faceLandmarks : result.pose.landmarks)[person]?.[index];
  if (layers.lines) {
    ctx.beginPath();
    measurement?.lines.forEach(([a, b]) => line(project(a), project(b)));
    for (let i = 1; i < selected.length; i++) {
      const a = locate(selected[i - 1]);
      const b = locate(selected[i]);
      if (a && b) line(project(a), project(b));
    }
    stroke("white", 4);
    stroke(red, 2);
  }
  for (const ref of [...(layers.lines && measurement ? measurement.points : []), ...selected]) {
    const point = locate(ref);
    if (!point) continue;
    const p = project(point);
    mark(p, red, 5, "white");
    hits.push({ ...p, ref });
  }
  ctx.restore();
  return hits;
}
