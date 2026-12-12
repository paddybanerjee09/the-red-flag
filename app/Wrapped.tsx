"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Camera, Download, Link2, RotateCcw, Share2, Ticket, X } from "lucide-react";
import type { PhotoResult } from "../lib/photo/edition";
import { buildWrapped, points, posters, type Slide } from "../lib/story";
import { Wordmark } from "./artwork";
import styles from "./Wrapped.module.css";

type Props = {
  possessive: string;
  photos: PhotoResult;
  onBack: () => void;
  onExit: () => void;
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
};

export default function Wrapped({ possessive, photos, onBack, onExit, soundButton, onSound }: Props) {
  const [position, setPosition] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const slides = buildWrapped(photos);

  const tools = (
    <div className="tools">
      {soundButton}
      <button type="button" className="circle" aria-label="Exit and clear answers" onClick={onExit}><X /></button>
    </div>
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [position]);

  const slide = slides[position];
  function show(index: number) {
    touch.current = null;
    if (index < 0) return onBack();
    setPosition(index);
    onSound?.(index < position ? 250 : 480);
  }

  if (!slide) return (
    <main className="onboarding">
      <header className="topbar bounds"><Wordmark />{tools}</header>
      <section className={`bounds ${styles.summary}`}>
        <div>
          <h1 ref={heading} tabIndex={-1}>{possessive} Wrapped</h1>
          {photos.map((photo, i) => (
            <section className={styles.group} key={i}>
              <h2>Photo {i + 1}</h2>
              {photo.observations.length > 0 && <p>{photo.observations.join(" · ")}</p>}
              {slides.filter(slide => slide.kind === "photo" && slide.photoNumber === i + 1).map((item, j) => (
                <article key={j}>
                  <h3>{item.title}</h3>
                  {item.score !== undefined && <strong>{points(item)}</strong>}
                  <p>{item.detail}</p>
                </article>
              ))}
            </section>
          ))}
          <div className={styles.actions}>
            <button className="pill" onClick={() => show(0)}><RotateCcw size={18} /> Replay Wrapped</button>
            <button onClick={onBack}>Edit profile</button>
            <button onClick={onExit}>Start over</button>
          </div>
        </div>
        <Export slides={slides} />
      </section>
    </main>
  );

  const Motif = slide.kind === "photo" ? Camera : Ticket;
  return (
    <main className={styles.player} data-kind={slide.kind} data-theme={position % 4} onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") show(position - 1);
      if (event.key === "ArrowRight") show(position + 1);
    }}>
      <div className={styles.stage}>
        <header>
          <div className={styles.tracks} aria-hidden="true">
            {slides.map((_, i) => <i key={i} data-filled={i <= position} />)}
          </div>
          <b>{position + 1} / {slides.length}</b>{tools}
        </header>
        <article key={position} className={styles.scene}
          onTouchStart={event => {
            const finger = event.touches[0];
            touch.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
          }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={event => {
            if (!touch.current) return;
            const finger = event.changedTouches[0];
            const dx = finger.clientX - touch.current.x;
            const dy = finger.clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) show(position + (dx < 0 ? 1 : -1));
          }}>
          <span className={styles.badge} aria-hidden="true"><Motif strokeWidth={2.4} /></span>
          <h1 ref={heading} tabIndex={-1}>
            <span className={styles.label}>{possessive} Wrapped · Photo {slide.photoNumber}</span>
            {slide.title}
          </h1>
          {slide.score !== undefined && (
            <p className={styles.metric}>
              <strong>{slide.score}</strong> / 100 photo style points
            </p>
          )}
          {slide.lines && <ol>{slide.lines.map(line => <li key={line}>{line}</li>)}</ol>}
          <p>{slide.detail}</p>
        </article>
        <div className={styles.controls}>
          <button onClick={() => show(position - 1)} aria-label={position ? "Previous" : "Edit profile"}><ArrowLeft /></button>
          <button onClick={() => show(slides.length)}>Summary</button>
          <button onClick={() => show(position + 1)} aria-label={position + 1 === slides.length ? "View summary" : "Next"}><ArrowRight /></button>
        </div>
      </div>
    </main>
  );
}

type Poster = ReturnType<typeof posters>[number];

function drawPoster(canvas: HTMLCanvasElement, poster: Poster) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const height = canvas.height;
  const accent = "#56f5b2";
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1080, height);
  ctx.fillStyle = "#090909";
  ctx.textAlign = "center";
  ctx.font = 'bold 46px "Space Grotesk Variable", sans-serif';
  ctx.fillText("TheRedFlag   /   " + poster.edition, 540, 104);
  ctx.fillRect(70, 150, 940, 6);
  ctx.save();
  ctx.translate(540, height * .41);
  ctx.rotate(-.08);
  ctx.fillStyle = "#ff293c";
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const r = i % 2 ? 174 : 246;
    ctx.lineTo(r * Math.cos(i * Math.PI / 16), r * Math.sin(i * Math.PI / 16));
  }
  ctx.fill();
  const words = poster.title.toUpperCase().split(" ");
  const split = Math.ceil(words.length / 2);
  const lines = [words.slice(0, split).join(" "), words.slice(split).join(" ")].filter(Boolean);
  ctx.font = '900 156px "Barlow Condensed", sans-serif';
  lines.forEach((line, i) => {
    const y = (i - (lines.length - 1) / 2) * 156;
    ctx.fillStyle = "#090909";
    ctx.fillRect(-504, y - 82, 1008, 164);
    ctx.fillStyle = accent;
    ctx.fillText(line, 0, y + 54, 928);
  });
  ctx.restore();
  ctx.font = '900 106px "Barlow Condensed", sans-serif';
  ctx.fillText(poster.metric.toUpperCase(), 540, height * .74, 940);
  ctx.font = 'bold 58px "Space Grotesk Variable", sans-serif';
  ctx.fillText(poster.caption, 540, height * .74 + 76, 940);
  ctx.fillRect(70, height - 138, 940, 6);
  ctx.font = 'bold 40px "Space Grotesk Variable", sans-serif';
  ctx.fillText(poster.note, 540, height - 58, 940);
}

function Export({ slides }: { slides: Slide[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(1350);
  const [status, setStatus] = useState("");
  const options = posters(slides);
  const poster = options[index];
  useEffect(() => {
    if (canvas.current) drawPoster(canvas.current, poster);
  }, [poster, height]);

  async function send(action: "save" | "share" | "copy") {
    setStatus("");
    try {
      if (action === "copy") {
        await navigator.clipboard.writeText(location.origin);
        return setStatus("Website link copied.");
      }
      const image = canvas.current!;
      const blob = await new Promise<Blob | null>(resolve => image.toBlob(resolve));
      if (!blob) throw new Error("Image unavailable");
      const file = new File([blob], "red-flag-wrapped.png", { type: "image/png" });
      if (action === "share") {
        if (!navigator.canShare?.({ files: [file] })) return setStatus("Sharing isn’t available here. Save the image instead.");
        await navigator.share({ files: [file] });
        return;
      }
      const link = document.createElement("a");
      link.download = file.name;
      link.href = URL.createObjectURL(file);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("That didn’t work. Please try again.");
    }
  }

  return (
    <section className={styles.export}>
      <h2>Share a card</h2>
      <p>Only the poster below is included. Names and photos stay out.</p>
      <div className={styles.formats}>
        {options.length > 1 && <select aria-label="Poster" value={index} onChange={event => setIndex(Number(event.target.value))}>
          {options.map((option, i) => <option value={i} key={i}>{option.metric} · {option.title}</option>)}
        </select>}
        <select aria-label="Export format" value={height} onChange={event => setHeight(Number(event.target.value))}>
          <option value={1080}>Square (1∶1)</option>
          <option value={1350}>Portrait (4∶5)</option>
          <option value={1920}>Story (9∶16)</option>
        </select>
      </div>
      <canvas ref={canvas} width={1080} height={height} role="img"
        aria-label={[poster.edition, poster.title, poster.metric, poster.caption, poster.note].join(". ")} />
      <div className={styles.actions}>
        <button className="pill" onClick={() => send("share")}><Share2 size={18} /> Share</button>
        <button onClick={() => send("save")}><Download size={18} /> Save image</button>
        <button onClick={() => send("copy")}><Link2 size={18} /> Copy website link</button>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
