import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Brain, Calculator, Car, Check, Code, Crown,
  Dumbbell, Eye, Flag, Gem, GraduationCap, Guitar, Heart, Laptop, LockKeyhole,
  Martini, MessageCircle, Music, Orbit, Palette, PawPrint, Piano, Puzzle,
  RotateCcw, Salad, ScrollText, Search, Share2, Sparkles, Star, Sun, X,
} from "lucide-react";
import { LocationMap, Sticker, Wordmark } from "./artwork";
import EndScreen, { StoryShare } from "./endscreen";
import { Portrait } from "./portrait";
import { premium, type Story } from "./story";

type Props = {
  story: Story;
  name: string;
  self: boolean;
  profile: { age: string; birthday?: string; gender: string; into: string; relationship: string; photos: File[] };
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
  onClose: () => void;
  onRestart: () => void;
};

const cards = [
  { id: "intro", label: "Intro" },
  { id: "score", label: "Cheater Score" },
  { id: "excuse", label: "Go-to Excuse" },
  { id: "caught", label: "Odds of Getting Caught" },
  { id: "lavender", label: "Lavender Relationship Probability" },
  { id: "type", label: "Cheater Type" },
  { id: "spot", label: "Cheat Where" },
  { id: "partner", label: "Cheating With" },
  { id: "premium", label: "Premium" },
  { id: "summary", label: "Summary" },
] as const;
type Card = typeof cards[number]["id"];
type Phase = "hidden" | "building" | "revealed";
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const tiles = [0, 1, 2, 3, 4, 5];
const estimates = ["0–33", "34–66", "67–100"];

// Card changes run as one continuous scene: the shared backdrop keeps moving
// while an inert copy of the outgoing card lifts away and the next one rises
// in. The live card mounts at once, so taps and drags are never blocked.
let flowing = 0;
function flow(update: () => void, back: boolean) {
  if (reduced()) return update();
  const root = document.documentElement;
  const old = document.querySelector<HTMLElement>(".wrapped .stage > .card");
  const layer = document.querySelector<HTMLElement>(".wrapped .ghosts");
  if (old && layer) {
    const ghost = old.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("tabindex");
    ghost.removeAttribute("aria-label");
    ghost.inert = true;
    layer.replaceChildren(ghost);
    ghost.scrollTop = old.scrollTop;
    ghost.addEventListener("animationend", event => { if (event.target === ghost) ghost.remove(); });
  }
  root.dataset.flow = back ? "back" : "forward";
  update();
  const run = ++flowing;
  // Outlasts the .1s delay and .75s entrance; only the latest change clears it.
  window.setTimeout(() => {
    if (run !== flowing) return;
    delete root.dataset.flow;
    layer?.replaceChildren();
  }, 950);
}

function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i, all) => <span key={i}>
    <span className="word" style={{ "--i": i } as CSSProperties}>{word}</span>{i < all.length - 1 && " "}
  </span>);
}

// Backdrop shapes and the recurring photo. Each card only changes CSS
// variables, so everything glides to its next position instead of resetting.
function Scenery({ card, word, photo }: { card: Card; word: string; photo?: File }) {
  const line = Array.from({ length: 6 }, () => word).join("  ✦  ");
  return <div className="scenery" aria-hidden="true">
    <i className="blob one" /><i className="blob two" /><i className="blob three" />
    <div className="marquee" key={card}><span>{line}  ✦  {line}  ✦  </span></div>
    {photo && <div className="figure"><Portrait file={photo} /></div>}
  </div>;
}

function Burst() {
  return <svg className="burst" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M100 0l14 38 35-21-8 40 40-6-27 31 37 18-38 13 26 32-41-2 9 40-34-23-13 39-13-39-34 23 9-40-41 2 26-32-38-13 37-18-27-31 40 6-8-40 35 21z" />
  </svg>;
}

function PhotoSpread({ photos }: { photos: File[] }) {
  return <div className="photo-spread" data-count={photos.length}>
    <Burst />
    {photos.map((file, i) => (
      <div key={i} style={{ "--i": i } as CSSProperties}><Portrait file={file} /></div>
    ))}
    <Sticker />
    <Sparkles aria-hidden="true" />
  </div>;
}

function Stat({ value, percent, phase, guess, predict, reveal }: {
  value: number; percent: boolean; phase: Phase; guess?: number;
  predict: (i: number) => void; reveal: () => void;
}) {
  const hit = guess === (value <= 33 ? 0 : value <= 66 ? 1 : 2);
  if (phase === "revealed") {
    return <div className="stat-payoff">
      <p className="number" data-hundred={value === 100}>{value}<small>{percent ? "%" : "/100"}</small></p>
      {percent && <div className="meter" aria-hidden="true"><i style={{ width: value + "%" }} /></div>}
      {guess !== undefined && <p className="guess-note">
        {hit ? <Check /> : <Eye />} Estimate {estimates[guess]} · {hit ? "Within range" : "Outside range"}
      </p>}
    </div>;
  }

  return <>
    <button className="dial" type="button" onClick={reveal} aria-label="Reveal result">
      {percent ? <Eye aria-hidden="true" /> : <Burst />}
      <span className="mystery-mark" aria-hidden="true">?</span>
    </button>
    <div className="estimate" role="group" aria-label="Estimate the result">
      <p>{phase === "building" ? "Comparing estimates…" : "Estimate the range or tap to reveal"}</p>
      {estimates.map((range, i) => <button key={range} type="button" data-selected={guess === i}
        onClick={() => predict(i)}>{range}{percent && "%"}</button>)}
    </div>
  </>;
}

function LavenderField({ cleared, clear, phase, value }: {
  cleared: number[]; clear: (tile: number) => void; phase: Phase; value: number;
}) {
  return <>
    <div className="field">
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <g id="sprig" strokeLinecap="round">
            <path d="M0 0Q-5-18 0-60" stroke="#18453a" strokeWidth="3" fill="none" />
            <path d="M0-6Q-20-15-17-29Q-5-26 0-6M0-16Q4-33 14-30Q12-17 0-16" fill="#318958" />
            <path d="M0-6Q-17-22-16-28Q-5-26 0-6M0-16Q4-33 14-30Z" fill="#95da78" />
            <ellipse cy="-72" rx="5" ry="9" fill="#6544d0" />
            {[0, 1, 2, 3].map(i => <g key={i} transform={"translate(0 " + (-64 + 8 * i) + ")"}>
              <ellipse rx="5" ry="9" transform="rotate(-45) translate(-2 -2)" fill={i % 2 ? "#6f38d7" : "#9260f7"} />
              <ellipse rx="5" ry="9" transform="rotate(45) translate(2 -2)" fill="#4a21a9" />
              <path d="M-5-5l2 2" stroke="#e5ceff" strokeWidth="2" />
            </g>)}
          </g>
        </defs>
      </svg>
      <span className="field-sun" aria-hidden="true" />
      <p className="number" data-hundred={phase === "revealed" && value === 100}>{phase === "revealed" ? value + "%" : "?"}</p>
      {tiles.map(i => <button className="flower-tile" type="button" key={i} disabled={cleared.includes(i)}
        aria-label={"Clear lavender patch " + (i + 1)} onClick={() => clear(i)}>
        <svg viewBox="0 0 120 118" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d="M-5 69Q50 28 124 69V125H-5" fill="#80ce86" />
          {[0, 1, 2, 3, 4, 5, 6].map(j => (
            <use href="#sprig" key={j}
              transform={`translate(${12 + j % 4 * 31 + (j >= 4 ? 16 : 0)} ${j >= 4 ? 132 : 103}) rotate(${(j*7 + i*3)%25 - 12}) scale(${.83 + (i+j)%4 * .1})`} />
          ))}
        </svg>
      </button>)}
    </div>
    {phase !== "revealed" && <p className="instruction" role="status">Clear the lavender · {cleared.length} / {tiles.length}</p>}
  </>;
}

// Each catalog entry gets its own symbol on the connected piece.
const symbols: Record<string, typeof Star> = {
  "The Tech Bro": Laptop, "The Gym Guy": Dumbbell, "The Basic Guy": Martini,
  "The Old Rich Billionaire": Crown, "The Quant Bro": Calculator, "The Math Nerd": Brain,
  "The Piano Guy": Piano, "The Sensitive Englishman": Heart, "The Art Guy": Palette,
  "The Stinky CS Student": Code, "The Wattpad Guy": ScrollText, "The Rockstar": Guitar,
  "The Influencer": Star, "The Furry": PawPrint, "The Trump Supporter": Flag,
  "The Frat Boy": GraduationCap, "The Performative Male": BookOpen, "The Car Guy": Car,
  "The Labubu Guy": Puzzle, "The Discord Mod": MessageCircle, "The Almond Mom": Salad,
  "The Alt Girl": Music, "The Yoga Girl": Sun, "The Pilates Princess": Dumbbell,
  "The Dubai Matcha Influencer": Gem, "The Pick-Me": Heart, "The Nerd Girl": Brain,
  "The Crystal Girl": Orbit, "The True-Crime Obsessive": Search, "The Sorority Girl": GraduationCap,
  "The Texas Girl": Star, "One of the Boys": Martini,
};

function PartnerPuzzle({ photo, title, phase, connect }: {
  photo: File; title: string; phase: Phase; connect: () => void;
}) {
  const [selected, setSelected] = useState(false);
  const [near, setNear] = useState(false);
  const slot = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const Symbol = symbols[title] ?? Star;
  const joined = phase !== "hidden";

  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || event.pointerId !== start.pointer || !slot.current) return false;
    const target = slot.current.getBoundingClientRect();
    // Leave the last drag position as the start of the snap or return transition.
    event.currentTarget.style.left = event.clientX - start.x + "px";
    event.currentTarget.style.top = event.clientY - start.y + "px";
    const piece = event.currentTarget.getBoundingClientRect();
    const close = Math.hypot(piece.x - target.x, piece.y - target.y) < target.width * .38;
    setNear(close);
    return close;
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const matched = event.type === "pointerup" && move(event);
    drag.current = null;
    event.currentTarget.style.left = "";
    event.currentTarget.style.top = "";
    event.currentTarget.style.transition = "";
    setNear(false);
    if (matched) connect();
  }

  return <>
    <div className="puzzle" data-near={near || selected} data-joined={joined}>
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id="cut-left" clipPathUnits="objectBoundingBox">
            <path d="M0 0H.8V.4C1.07 .25 1.07 .75 .8 .6V1H0Z" />
          </clipPath>
          <clipPath id="cut-right" clipPathUnits="objectBoundingBox">
            <path d="M0 0H1V1H0V.6C.3375 .75 .3375 .25 0 .4Z" />
          </clipPath>
        </defs>
      </svg>
      <div className="puzzle-photo"><Portrait file={photo} /></div>
      <button ref={slot} className="puzzle-slot" type="button" aria-label="Place the missing piece"
        aria-disabled={!selected || joined} onClick={() => { if (selected) connect(); }}>
        <Puzzle aria-hidden="true" />
      </button>
      <button className="puzzle-piece" type="button" disabled={joined} aria-pressed={selected}
        aria-label="Select the missing piece" onClick={() => setSelected(true)}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const piece = event.currentTarget;
          drag.current = { x: event.clientX - piece.offsetLeft, y: event.clientY - piece.offsetTop, pointer: event.pointerId };
          piece.style.transition = "none";
        }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        {phase === "revealed" ? <span className="diagram" aria-hidden="true"><Symbol /><i /><i /><i /></span> : "?"}
      </button>
    </div>
    {phase === "revealed" ? <p className="title">{title}.</p> :
      <p className="instruction" role="status">{joined ? "Match located" : selected
        ? "Tap the outline to connect" : "Drag the piece into the outline"}</p>}
  </>;
}

function Summary({ story, photos, possessive }: { story: Story; photos: File[]; possessive: string }) {
  return <div className="poster">
    <div className="poster-head"><Wordmark />
      <div className="poster-photos">
        {photos.map((file, i) => <Portrait key={i} file={file} />)}
      </div>
    </div>
    <p className="poster-title">{possessive} Cheater Wrapped</p>
    <dl>
      <div className="big"><dt>Cheater Score</dt><dd>{story.score}<small>/100</small></dd></div>
      <div className="big"><dt>Getting caught</dt><dd>{story.caught}<small>%</small></dd></div>
      <div><dt>Type</dt><dd>{story.type.title}</dd></div>
      <div><dt>Cheating with</dt><dd>{story.partner.title}</dd></div>
      <div><dt>Excuse</dt><dd>“{story.excuse}”</dd></div>
      <div><dt>Cheat spot</dt><dd>{story.spot.place}</dd></div>
      <div><dt>Lavender odds</dt><dd>{story.lavender}%</dd></div>
    </dl>
    <p className="slogan">Don’t get your hopes up.</p>
  </div>;
}

export default function Wrapped({ story, name, self, profile, soundButton, onSound, onClose, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [revealed, setRevealed] = useState<Card[]>([]);
  const [building, setBuilding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [guesses, setGuesses] = useState<Partial<Record<Card, number>>>({});
  const [cleared, setCleared] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const slide = useRef<HTMLElement>(null);
  const hold = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const { id, label } = cards[index];
  const result = id !== "intro" && id !== "premium" && id !== "summary";
  const shown = !result || revealed.includes(id);
  const phase: Phase = shown ? "revealed" : building ? "building" : "hidden";
  const possessive = self ? "Your" : name + "’s";
  const is = self ? "are you" : "is " + name;
  const photos = profile.photos;

  function replay() {
    onSound?.(220);
    setEnded(false);
    setRevealed([]);
    setCleared([]);
    setGuesses({});
    setLocked(false);
    flow(() => setIndex(0), true);
  }

  function complete() {
    setBuilding(false);
    setCelebrate(!reduced());
    setRevealed(current => [...current, id]);
    onSound?.(id === "score" || id === "caught" ? 95 : 660);
  }

  function reveal() {
    if (shown || building) return;
    if (reduced()) return complete();
    onSound?.(240);
    setBuilding(true);
  }

  function clear(tile: number) {
    if (phase !== "hidden" || cleared.includes(tile)) return;
    setCleared([...cleared, tile]);
    if (cleared.length === tiles.length - 1) reveal();
    else onSound?.(340 + cleared.length * 90);
  }

  function predict(guess: number) {
    if (phase !== "hidden") return;
    setGuesses({ ...guesses, [id]: guess });
    reveal();
  }

  function go(next: number) {
    if (next < 0 || paused || sharing) return;
    if (building) {
      // Back can interrupt a buildup. Never commit a partial answer.
      if (next >= index) return;
      setBuilding(false);
      if (id === "lavender") setCleared(cleared.slice(0, -1));
    }
    setCelebrate(false);
    onSound?.(next < index ? 220 : 330 + next * 35);
    if (next === cards.length) flow(() => setEnded(true), false);
    else flow(() => setIndex(next), next < index);
  }

  function advance() {
    if (building || paused || sharing) return;
    if (shown) return go(index + 1);
    if (id === "lavender") return clear(tiles.find(n => !cleared.includes(n))!);
    reveal();
  }

  // The same CSS timeline drives the graphics and the reveal beat. Pausing
  // freezes both. If motion is turned off mid-sequence there is no animationend.
  const skipMotion = useEffectEvent(() => {
    if (building && reduced()) complete();
  });
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", skipMotion);
    return () => motion.removeEventListener("change", skipMotion);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    slide.current?.focus({ preventScroll: true });
  }, [index, ended]);

  useEffect(() => {
    if (shown && document.activeElement === document.body) slide.current?.focus({ preventScroll: true });
  }, [shown]);

  function releaseHold() {
    window.clearTimeout(hold.current);
    setPaused(false);
  }

  useEffect(() => {
    window.addEventListener("pointerup", releaseHold);
    window.addEventListener("pointercancel", releaseHold);
    window.addEventListener("blur", releaseHold);
    return () => {
      window.clearTimeout(hold.current);
      window.removeEventListener("pointerup", releaseHold);
      window.removeEventListener("pointercancel", releaseHold);
      window.removeEventListener("blur", releaseHold);
    };
  }, []);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (ended || sharing || event.altKey || event.ctrlKey || event.metaKey) return;
    const control = event.target instanceof Element && event.target.closest("button, a, input");
    if (event.key === "Escape") return onClose();
    if (event.key === "ArrowRight" || (event.key === " " && !control)) {
      event.preventDefault();
      if (!event.repeat) advance();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (!event.repeat) go(index - 1);
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (ended) {
    return <EndScreen story={story} name={name} self={self} profile={profile} soundButton={soundButton}
      onClose={onClose} onRestart={onRestart} onReplay={replay} />;
  }

  const questions: Record<Exclude<Card, "intro">, string> = {
    score: `How likely ${is} to cheat?`,
    excuse: `What’s ${self ? "your" : possessive} go-to excuse?`,
    caught: `How likely ${is} to get caught?`,
    lavender: `${self ? "Are you" : "Is " + name} in a lavender relationship?`,
    type: `What kind of cheater ${is}?`,
    spot: "Where does it happen?",
    partner: `Who ${is} cheating with?`,
    premium: "The full picture.",
    summary: "That’s a wrap.",
  };
  const lines: Partial<Record<Card, string>> = {
    score: story.scoreLine, caught: story.caughtLine, lavender: story.lavenderLine,
    type: story.type.line, spot: story.spot.line, partner: story.partner.line,
  };

  function hero() {
    switch (id) {
      case "intro": return <PhotoSpread photos={photos} />;
      case "score":
      case "caught":
        return <Stat value={story[id]} percent={id === "caught"} guess={guesses[id]} phase={phase}
          predict={predict} reveal={reveal} />;
      case "excuse": return <div className="chat">
        <p className="bubble sent">who was that??</p>
        {shown ? <>
          <p className="bubble received">“{story.excuse}”</p>
          <p className="receipt">Read 2:14 a.m.</p>
        </> : <button className="reply-trigger" type="button" onClick={reveal}>
          <span className="typing" aria-hidden="true">?<i /><i /><i /></span>
          {building ? "Typing…" : "Read the reply"}
        </button>}
      </div>;
      case "lavender": return <LavenderField cleared={cleared} clear={clear} phase={phase} value={story.lavender} />;
      case "type": return shown ? <>
        <div className="emblem" aria-hidden="true"><Burst /><Sparkles /></div>
        <p className="title">{story.type.title}.</p>
      </> : <button type="button" className="deck" onClick={reveal}>
        <span><Heart /><b>?</b><Heart /></span>Reveal type
      </button>;
      case "spot": return <div className="pass">
        <div className="pass-head"><span>Location check-in</span><Flag aria-hidden="true" /></div>
        <button type="button" className="map-trigger" onClick={shown ? advance : reveal}
          aria-label={shown ? "Next card" : "Zoom to the destination"}>
          <LocationMap spot={story.spot.id} phase={phase} />
        </button>
        {shown ? <div className="destination">
          <strong>{story.spot.place}</strong>
          <dl>
            <div><dt>Name</dt><dd>{name}</dd></div>
            <div><dt>Time</dt><dd>{story.spot.time}</dd></div>
            <div><dt>Alibi</dt><dd>{story.spot.alibi}</dd></div>
            <div><dt>Status</dt><dd>Checked in</dd></div>
          </dl>
        </div> : <p className="instruction">{building ? "Locating destination…" : "Tap to zoom in"}</p>}
      </div>;
      case "partner": return <PartnerPuzzle photo={photos[0]} title={story.partner.title} phase={phase} connect={reveal} />;
      case "premium": return <>
        <ul className="locked">
          {premium.map(item => <li key={item.id}>
            <span className="blurred" aria-hidden="true"><i /><i /><i /></span>
            <LockKeyhole aria-hidden="true" /><strong>{item.title}</strong><span className="visually-hidden">Locked</span>
          </li>)}
        </ul>
        <button type="button" className="pill" onClick={() => setLocked(true)}>
          <LockKeyhole size={18} /> Unlock with Premium
        </button>
        <p className="locked-note" role="status">{locked && "Premium is coming soon."}</p>
      </>;
      case "summary": return <Summary photos={photos} story={story} possessive={possessive} />;
    }
  }

  return <>
    <main className="wrapped" data-slide={id} data-shown={shown} data-phase={phase} data-paused={paused || sharing}
      data-long-name={!self && name.length > 16}>
      <div className="stage">
        <Scenery card={id} word={label.toUpperCase()} photo={photos[0]} />
        <header className="story-bar">
          <span className="position">{String(index + 1).padStart(2, "0")} / {cards.length}</span>
          <div className="segments" role="progressbar" aria-label="Story progress"
            aria-valuemin={1} aria-valuemax={cards.length} aria-valuenow={index + 1}
            aria-valuetext={`${index + 1} of ${cards.length}: ${label}`}>
            {cards.map((card, i) => <i key={card.id} data-done={i < index} data-current={i === index} />)}
          </div>
          <div className="tools">
            {soundButton}
            <button type="button" className="circle" aria-label="Close Wrapped" title="Close Wrapped" onClick={onClose}><X /></button>
          </div>
        </header>
        <div className="ghosts" aria-hidden="true" />
        <section key={id} ref={slide} tabIndex={-1} className={"card card-" + id}
          aria-roledescription="slide" aria-label={`${index + 1} of ${cards.length}: ${label}`}
          onPointerDown={event => {
            held.current = false;
            swipe.current = event.isPrimary && !(event.target as Element).closest("button")
              ? { x: event.clientX, y: event.clientY } : null;
            if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button") || reduced()) return;
            hold.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 300);
          }}
          onPointerUp={event => {
            const start = swipe.current;
            if (!start || held.current) return;
            const dx = event.clientX - start.x;
            if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(event.clientY - start.y) * 1.5) {
              swipe.current = null;
              return;
            }
            held.current = true; // swallow the click that follows the swipe
            window.clearTimeout(hold.current);
            if (dx < 0) advance();
            else go(index - 1);
          }}
          onClick={event => {
            if (held.current || (event.target as Element).closest("button")) return;
            const { left, width } = event.currentTarget.getBoundingClientRect();
            if (event.clientX < left + width * .13) go(index - 1);
            else if (id !== "partner" || shown || event.clientX > left + width * .87) advance();
          }}>
          <div className="card-copy">
            <p className="kicker">{id === "intro" ? "Cheater Wrapped" : id === "summary" ? possessive + " Cheater Wrapped" : label}</p>
            <h2 className="prompt">{id === "intro"
              ? <span className="opener"><span><Words text={`So, ${self ? "you" : name}…`} /></span><span>We have a lot to unpack.</span></span>
              : <Words text={questions[id]} />}</h2>
            {shown && lines[id] && <p className="line">{lines[id]}</p>}
            {id === "summary" && <div className="actions">
              <button type="button" className="pill" onClick={advance}>See everything &amp; share <ArrowRight size={18} /></button>
              <button type="button" className="pill ghost" onClick={replay}><RotateCcw size={18} /> Replay</button>
            </div>}
          </div>
          <div className="card-hero" aria-live="polite">
            {hero()}
            {celebrate && <div aria-hidden="true" className="shards" onAnimationEnd={() => setCelebrate(false)}>
              {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ rotate: i * 22.5 + "deg" }} />)}
            </div>}
          </div>
          {building && <span className="reveal-beat" aria-hidden="true" onAnimationIteration={() => onSound?.(460)}
            onAnimationEnd={complete} />}
        </section>
        {paused && <span className="hold-note" role="status">Paused</span>}
        <nav className="story-nav" aria-label="Story">
          <button type="button" aria-label="Previous" disabled={index === 0} onClick={() => go(index - 1)}>
            <ArrowLeft /><span>Previous</span>
          </button>
          <button type="button" className="story-share" aria-label="Share this story" onClick={() => setSharing(true)}>
            <Share2 /><span>Share this story</span>
          </button>
          <button type="button" className="story-next" aria-label="Next" aria-disabled={building} onClick={advance}>
            <span>Next</span><ArrowRight />
          </button>
        </nav>
      </div>
    </main>
    {sharing && <StoryShare name={name} story={story} photos={photos}
      result={!shown || id === "intro" ? "intro" : result ? id : undefined}
      onDismiss={() => setSharing(false)} />}
  </>;
}
