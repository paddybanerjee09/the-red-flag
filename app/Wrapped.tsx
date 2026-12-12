"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Camera, Check, Clapperboard, Download, HeartCrack, Link2,
  MessageCircleHeart, PartyPopper, RotateCcw, Share2, Sparkles, Ticket, X,
} from "lucide-react";
import type { PhotoCard } from "../lib/photo/calibration";
import { buildWrapped, points, posters, scenes, type Slide } from "../lib/story";
import { Wordmark } from "./artwork";
import styles from "./Wrapped.module.css";

type Props = {
  name: string;
  self: boolean;
  attraction: string;
  photoCards: PhotoCard[];
  seed: number;
  onBack: () => void;
  onExit: () => void;
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
};

export default function Wrapped({ name, self, attraction, photoCards, seed, onBack, onExit, soundButton, onSound }: Props) {
  const [choices, setChoices] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const [position, setPosition] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const questions = scenes(choices[0]);
  const question = questions[step];
  const playing = step === questions.length;
  const [closingLine, setClosingLine] = useState("");

  useEffect(() => {
    if (!playing) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);

    async function personalize() {
      try {
        const response = await fetch("/api/wrapped", {
          method: "POST", signal, cache: "no-store",
          headers: { "Content-Type": "application/json", "X-Wrapped-Request": "1" },
          body: JSON.stringify({ attraction, choices }),
        });
        if (response.status !== 200) return;
        const result = await response.json();
        if (!signal.aborted && typeof result.detail === "string") setClosingLine(result.detail);
      } catch {
        // The authored ending is already available, even offline.
      }
    }
    void personalize();
    return () => controller.abort();
  }, [playing, attraction, choices]);

  const tools = (
    <div className="tools">
      {soundButton}
      <button type="button" className="circle" aria-label="Exit and clear answers" onClick={onExit}><X /></button>
    </div>
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step, position]);

  function move(next: number) {
    if (next < 0) return onBack();
    if (next === questions.length) setClosingLine("");
    setBack(next < step);
    setStep(next);
    onSound?.(next < step ? 230 : 420);
  }

  if (question) {
    const Icon = [Clapperboard, HeartCrack, MessageCircleHeart][step];
    return (
      <main className="onboarding" data-step={step + 4} data-back={back}>
        <header className="topbar bounds">
          <Wordmark />
          <div className="progress">
            <span>Scene {step + 1} of {questions.length}</span>
            <div>{questions.map((_, i) => <i key={i} data-filled={i <= step} />)}</div>
          </div>
          {tools}
        </header>
        <section className="question bounds" key={step}>
          <div className="step-art" aria-hidden="true">
            <div className="echoes">{[0, 1, 2, 3].map(i => <span key={i}>0{step + 1}</span>)}</div>
            <div className="stamp"><Icon /></div>
          </div>
          <form className="panel" onSubmit={event => {
            event.preventDefault();
            if (choices[step] !== undefined) move(step + 1);
          }}>
            <p className={styles.category}>Dating assessment</p>
            <h1 ref={heading} id="scene" tabIndex={-1}>{question.prompt}</h1>
            {step === 0 && <p className="hint">Choose the setting {self ? "you would" : <><strong>{name}</strong> would</>} pick.</p>}
            {step === questions.length - 1 && <p className="hint">When enabled, OpenAI uses these three responses and the date partner’s pronouns to write the closing line.</p>}
            <div className="options" role="radiogroup" aria-labelledby="scene">
              {question.answers.map((answer, i) => (
                <label key={answer}>
                  <input type="radio" name="scene" required checked={choices[step] === i}
                    onChange={() => {
                      setChoices([...choices.slice(0, step), i]);
                      onSound?.(510);
                    }} />
                  <em aria-hidden="true">{String.fromCharCode(65 + i)}</em>
                  <span>{answer}</span>
                  {choices[step] === i && <Check className="check" aria-hidden="true" size={20} />}
                </label>
              ))}
            </div>
            <button type="submit" className="pill next" disabled={choices[step] === undefined}>
              {step + 1 === questions.length ? "Play Wrapped" : "Continue"} <ArrowRight size={20} />
            </button>
            <button type="button" className="back" onClick={() => move(step - 1)}><ArrowLeft size={18} /> Back</button>
          </form>
        </section>
      </main>
    );
  }

  const slides = buildWrapped(photoCards, choices, seed);
  if (closingLine) slides[slides.length - 1].detail = closingLine;
  const slide = slides[position];
  function show(index: number) {
    touch.current = null;
    if (index < 0) return move(questions.length - 1);
    setPosition(index);
    onSound?.(index < position ? 250 : 480);
  }

  if (!slide) return (
    <main className="onboarding">
      <header className="topbar bounds"><Wordmark />{tools}</header>
      <section className={`bounds ${styles.summary}`}>
        <div>
          <h1 ref={heading} tabIndex={-1}>Your Wrapped</h1>
          {(["Photo edition", "Dating assessment"] as const).map(edition => {
            const group = slides.filter(item => item.edition === edition);
            return group.length > 0 && (
              <section className={styles.group} key={edition}>
                <h2>{edition}</h2>
                {group.map((item, i) => (
                  <article key={i}>
                    <h3>{item.title}</h3>
                    {item.score !== undefined && <strong>{points(item)}</strong>}
                    {item.lines && <ol>{item.lines.map(line => <li key={line}>{line}</li>)}</ol>}
                    <p>{item.detail}</p>
                  </article>
                ))}
              </section>
            );
          })}
          <div className={styles.actions}>
            <button className="pill" onClick={() => show(0)}><RotateCcw size={18} /> Replay Wrapped</button>
            <button onClick={onExit}>Start over</button>
          </div>
        </div>
        <Export slides={slides} />
      </section>
    </main>
  );

  const Motif = { photo: Camera, opening: Clapperboard, receipt: Ticket, index: Sparkles, role: HeartCrack, finale: PartyPopper }[slide.kind];
  return (
    <main className={styles.player} data-kind={slide.kind} onKeyDown={event => {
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
            <span className={styles.label}>{slide.edition}</span>
            {slide.title}
          </h1>
          {slide.score !== undefined && (
            <p className={styles.metric}>
              <strong>{slide.score}</strong> / 100 {slide.kind === "photo" ? "photo style points" : "index points"}
            </p>
          )}
          {slide.lines && <ol>{slide.lines.map(line => <li key={line}>{line}</li>)}</ol>}
          <p>{slide.detail}</p>
        </article>
        <div className={styles.controls}>
          <button onClick={() => show(position - 1)} aria-label="Previous"><ArrowLeft /></button>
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
  const accent = poster.edition === "Photo edition" ? "#56f5b2" : "#e5fa45";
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
          {options.map((option, i) => <option value={i} key={i}>{option.edition} · {option.title}</option>)}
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
