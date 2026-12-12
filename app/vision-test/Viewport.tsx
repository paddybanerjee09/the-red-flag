"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import type { Analysis, Measurement, Point, Reference } from "../../lib/vision/types";
import type { Layers } from "./layers";
import { draw, fit, maxZoom, move, type Hit } from "./draw";
import styles from "./Viewport.module.css";

type Props = {
  url: string;
  result: Analysis;
  layers: Layers;
  selected: Reference[];
  measurement?: Measurement;
  onSelect: (ref: Reference) => void;
  onHover: (ref: Reference | null) => void;
};

type Pointer = PointerEvent<HTMLCanvasElement>;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function position(canvas: HTMLCanvasElement, event: Pointer | WheelEvent) {
  const { left, top } = canvas.getBoundingClientRect();
  return { x: event.clientX - left, y: event.clientY - top };
}

export function Viewport({ url, result, layers, selected, measurement, onSelect, onHover }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0, dpr: 1 });
  const [view, setView] = useState(fit);
  const [hover, setHover] = useState<Hit | null>(null);
  const center = { x: size.width / 2, y: size.height / 2 };

  function highlight(hit: Hit | null) {
    if (hover === hit || (hover && hit && hover.ref.kind === hit.ref.kind &&
      hover.ref.person === hit.ref.person && hover.ref.index === hit.ref.index)) return;
    setHover(hit);
    onHover(hit?.ref ?? null);
  }

  useEffect(() => {
    const image = new Image();
    image.onload = () => setPhoto(image);
    image.src = url;
    return () => {
      image.onload = null;
      image.removeAttribute("src");
    };
  }, [url]);

  const clearHover = useEffectEvent(() => highlight(null));
  useLayoutEffect(() => {
    const element = canvas.current!;
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      clearHover();
      setSize({ width, height, dpr: window.devicePixelRatio });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    window.addEventListener("resize", resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  useLayoutEffect(() => {
    hits.current = draw(canvas.current!, size, view, photo, result, layers, selected, measurement);
  }, [size, view, photo, result, layers, selected, measurement]);

  function nearest(event: Pointer) {
    const cursor = position(event.currentTarget, event);
    let radius = event.pointerType === "touch" ? 20 : 10;
    let best: Hit | null = null;
    for (const hit of hits.current) {
      const d = distance(cursor, hit);
      if (d < radius) {
        best = hit;
        radius = d;
      }
    }
    return best;
  }

  function transform(factor: number, from = center, to = from) {
    highlight(null);
    setView((previous) => move(size, result, previous, factor, from, to));
  }

  const wheel = useEffectEvent((event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaMode === 0 ? event.deltaY : event.deltaY * 16;
    transform(Math.exp(-delta * 0.002), position(canvas.current!, event));
  });

  useEffect(() => {
    const element = canvas.current!;
    const zoom = (event: WheelEvent) => wheel(event);
    element.addEventListener("wheel", zoom, { passive: false });
    return () => element.removeEventListener("wheel", zoom);
  }, []);

  function press(event: Pointer) {
    const active = pointers.current;
    if (event.button !== 0 || active.size >= 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    active.set(event.pointerId, position(event.currentTarget, event));
    dragged.current = active.size > 1;
    highlight(null);
  }

  function drag(event: Pointer) {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) {
      if (!active.size) highlight(nearest(event));
      return;
    }
    const current = position(event.currentTarget, event);
    if (!dragged.current && distance(previous, current) < 4) return;
    dragged.current = true;
    const other = Array.from(active.values()).find((p) => p !== previous);
    if (other) {
      const factor = Math.max(1, distance(current, other)) / Math.max(1, distance(previous, other));
      transform(factor, middle(previous, other), middle(current, other));
    } else {
      transform(1, previous, current);
    }
    active.set(event.pointerId, current);
  }

  function release(event: Pointer) {
    if (!pointers.current.delete(event.pointerId) || dragged.current) return;
    const hit = nearest(event);
    if (hit) onSelect(hit.ref);
  }

  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case "ArrowLeft": transform(1, center, { ...center, x: center.x - 32 }); break;
      case "ArrowRight": transform(1, center, { ...center, x: center.x + 32 }); break;
      case "ArrowUp": transform(1, center, { ...center, y: center.y - 32 }); break;
      case "ArrowDown": transform(1, center, { ...center, y: center.y + 32 }); break;
      case "0": highlight(null); setView(fit); break;
      case "=": case "+": transform(1.5); break;
      case "-": transform(1 / 1.5); break;
      default: return;
    }
    event.preventDefault();
  }

  const point = hover && (hover.ref.kind === "face" ? result.face.faceLandmarks : result.pose.landmarks)
    [hover.ref.person]?.[hover.ref.index];

  return (
    <div className={styles.viewer}>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Photograph and landmarks. Arrow keys pan, plus and minus zoom, zero resets."
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onLostPointerCapture={(event) => pointers.current.delete(event.pointerId)}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
        onPointerLeave={() => highlight(null)}
        onKeyDown={keyboard}
      />
      {hover && point && (
        <>
          <span className={styles.target} style={{ left: hover.x, top: hover.y }} />
          <span className={styles.readout} style={{
            left: Math.max(6, Math.min(size.width - 150, hover.x - 16)),
            top: hover.y < 66 ? hover.y + 16 : hover.y - 62,
          }}>
            <strong>{hover.ref.kind} {hover.ref.person + 1} · #{hover.ref.index}</strong>
            {point.x.toFixed(4)}, {point.y.toFixed(4)}
          </span>
        </>
      )}
      <div className={styles.tools}>
        <button type="button" aria-label="Zoom out" disabled={view.zoom <= 1} onClick={() => transform(1 / 1.5)}>
          <Minus size={18} />
        </button>
        <span>{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" disabled={view.zoom >= maxZoom} onClick={() => transform(1.5)}>
          <Plus size={18} />
        </button>
        <button type="button" aria-label="Reset viewport" title="Reset viewport" onClick={() => setView(fit)}>
          <Scan size={18} />
        </button>
      </div>
    </div>
  );
}
