import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Brain, Calculator, Car, Check, Code, Crown,
  Dumbbell, Eye, Flag, Gem, GraduationCap, Guitar, Heart, Laptop, LockKeyhole,
  Martini, MessageCircle, Music, Orbit, Palette, PawPrint, Piano, Puzzle,
  RotateCcw, Salad, ScrollText, Search, Share2, Sparkles, Star, Sun, X,
} from "lucide-react";
import { LocationMap, Sticker, Wordmark } from "./artwork";
import EndScreen, { StoryShare } from "./endscreen";
import { PlaybackPortraits, Portrait } from "./portrait";
import { PhotoLabels, PhotoViewer } from "./PhotoViewer";
import type { PhotoSource } from "../lib/photo/references";
import { sceneCopy } from "./scene";
import { premium, type Story } from "./story";

type Props = {
  story: Story;
  name: string;
  self: boolean;
  profile: { age: string; gender: string; into: string; relationship: string; photos: File[] };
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
  { id: "credibility", label: "Alibi Credibility" },
  { id: "type", label: "Cheater Type" },
  { id: "spot", label: "Cheat Where" },
  { id: "partner", label: "Cheating With" },
  { id: "premium", label: "Premium" },
  { id: "summary", label: "Summary" },
] as const;
type Card = typeof cards[number]["id"];
type Phase = "hidden" | "building" | "revealed";
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const estimates = ["0–33", "34–66", "67–100"];

function clearFlow(layer: HTMLElement) {
  layer.replaceChildren();
  delete layer.dataset.flow;
}

// The new card stays interactive throughout. Keep a still copy of a settled
// card for the exit, but never clone a second scene during rapid navigation.
function flow(layer: HTMLElement | null, old: HTMLElement | null, from: Card, back: boolean, revisiting: boolean) {
  if (!old || !layer || reduced()) return;
  // Mobile revisits favour navigation over a second full-size card layer.
  const compactReturn = (back || revisiting) && matchMedia("(max-width: 600px), (max-height: 510px)").matches;
  const quick = layer.hasChildNodes() || compactReturn;
  const top = quick ? 0 : old.scrollTop;
  const wash = document.createElement("div");
  wash.className = "wash";
  layer.dataset.slide = from;
  layer.dataset.flow = back ? "back" : "forward";
  layer.toggleAttribute("data-quick", quick);
  layer.toggleAttribute("data-revisit", revisiting);
  layer.replaceChildren(wash);
  if (!quick) {
    const ghost = old.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.querySelectorAll(".shards, .reveal-beat").forEach(node => node.remove());
    layer.append(ghost);
    if (top) ghost.scrollTop = top;
  }

  // The wash outlasts both card animations. Keep quick/revisit flags for
  // this card so finishing the wash doesn't restart its child animations.
  const clear = () => {
    if (wash.parentNode === layer) clearFlow(layer);
  };
  wash.addEventListener("animationend", clear);
  wash.addEventListener("animationcancel", clear);
}

function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i, all) => <span key={i}>
    <span className="word" style={{ "--i": i } as CSSProperties}>{word}</span>{i < all.length - 1 && " "}
  </span>);
}

// Backdrop shapes and the recurring photo. Each card only changes CSS
// variables, so everything glides to its next position instead of resetting.
function Scenery({ card, word, photo }: { card: Card; word: string; photo?: File }) {
  // Bound the width of the moving text layer, even for long card names.
  const repeats = Math.ceil(36 / (word.length + 3));
  const line = (word + "  ✦  ").repeat(repeats);
  return <div className="scenery" aria-hidden="true">
    <i className="blob one" /><i className="blob two" /><i className="blob three" />
    <div className="marquee" key={card}><span style={{ animationDuration: repeats * 40 / 6 + "s" }}>{line}{line}</span></div>
    {photo && <div className="figure"><Portrait cropped file={photo} /></div>}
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
      <div key={i} style={{ "--i": i } as CSSProperties}><Portrait cropped file={file} /></div>
    ))}
    <Sticker />
    <Sparkles aria-hidden="true" />
  </div>;
}

function Stat({ value, kind, phase, guess, predict, reveal }: {
  value: number; kind: "score" | "caught" | "credibility"; phase: Phase; guess?: number;
  predict: (i: number) => void; reveal: () => void;
}) {
  const hit = guess === (value <= 33 ? 0 : value <= 66 ? 1 : 2);
  if (phase === "revealed") {
    return <div className="stat-payoff">
      <p className="number" data-hundred={value === 100}>{value}<small>{kind === "score" ? "/100" : "%"}</small></p>
      {kind === "caught" && <div className="meter" aria-hidden="true"><i style={{ width: value + "%" }} /></div>}
      {guess !== undefined && <p className="guess-note">
        {hit ? <Check /> : <Eye />} Estimate {estimates[guess]} · {hit ? "Within range" : "Outside range"}
      </p>}
    </div>;
  }

  return <>
    <button className="dial" type="button" onClick={reveal} aria-label="Reveal result">
      {kind === "caught" ? <Eye aria-hidden="true" /> : <Burst />}
      <span className="mystery-mark" aria-hidden="true">?</span>
    </button>
    {kind !== "credibility" && <div className="estimate" role="group" aria-label="Estimate the result">
      <p>{phase === "building" ? "Comparing estimates…" : "Estimate the range or tap to reveal"}</p>
      {estimates.map((range, i) => <button key={range} type="button" data-selected={guess === i}
        onClick={() => predict(i)}>{range}{kind === "caught" && "%"}</button>)}
    </div>}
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
  const Symbol = Object.hasOwn(symbols, title) ? symbols[title] : Puzzle;
  const joined = phase !== "hidden";

  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || event.pointerId !== start.pointer || !slot.current) return false;
    const target = slot.current.getBoundingClientRect();
    // Both buttons share an origin and size. Use the live slot to account for
    // scrolling or an entrance still in flight, without measuring after a write.
    const dx = event.clientX - start.x * target.width - target.left;
    const dy = event.clientY - start.y * target.height - target.top;
    event.currentTarget.style.translate = `${100 * dx / target.width}% ${100 * dy / target.height}%`;
    const close = Math.hypot(dx, dy) < target.width * .38;
    setNear(close);
    return close;
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const matched = event.type === "pointerup" && move(event);
    drag.current = null;
    event.currentTarget.style.translate = "";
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
      <div className="puzzle-photo"><Portrait cropped file={photo} /></div>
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
          const rect = piece.getBoundingClientRect();
          drag.current = {
            x: (event.clientX - rect.left) / rect.width,
            y: (event.clientY - rect.top) / rect.height,
            pointer: event.pointerId,
          };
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
        {photos.map((file, i) => <Portrait cropped key={i} file={file} />)}
      </div>
    </div>
    <p className="poster-title">{possessive} Cheater Wrapped</p>
    <dl>
      <div className="big"><dt>Cheater Score</dt><dd>{story.score}<small>/100</small></dd></div>
      <div className="big"><dt>Getting caught</dt><dd>{story.caught}<small>%</small></dd></div>
      <div><dt>Type</dt><dd>{story.type.title}</dd></div>
      <div><dt>Cheating with</dt><dd>{story.partner.title}</dd></div>
      <div><dt>Excuse</dt><dd>{sceneCopy(story).reply}</dd></div>
      <div><dt>Cheat spot</dt><dd>{story.scene.venue}</dd></div>
      <div><dt>Alibi credibility</dt><dd>{story.credibility}%</dd></div>
    </dl>
    <p className="slogan">Don’t get your hopes up.</p>
  </div>;
}

export default function Wrapped(props: Props) {
  return <PlaybackPortraits><Player {...props} /></PlaybackPortraits>;
}

function Player({ story, name, self, profile, soundButton, onSound, onClose, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const [overlay, setOverlay] = useState<"share" | PhotoSource | null>(null);
  const [revealed, setRevealed] = useState<Card[]>([]);
  const [building, setBuilding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [guesses, setGuesses] = useState<Partial<Record<Card, number>>>({});
  const [locked, setLocked] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const slide = useRef<HTMLElement>(null);
  const exitLayer = useRef<HTMLDivElement>(null);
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
  const sources = shown && result ? story.sources[id] : null;

  function replay() {
    onSound?.(220);
    setEnded(false);
    setRevealed([]);
    setGuesses({});
    setLocked(false);
    flow(exitLayer.current, slide.current, id, true, false);
    setIndex(0);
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

  function predict(guess: number) {
    if (phase !== "hidden") return;
    setGuesses({ ...guesses, [id]: guess });
    reveal();
  }

  function go(next: number) {
    if (next < 0 || paused || overlay !== null) return;
    if (building) {
      // Back can interrupt a buildup. Never commit a partial answer.
      if (next >= index) return;
      setBuilding(false);
    }
    setCelebrate(false);
    onSound?.(next < index ? 220 : 330 + next * 35);
    if (next === cards.length) return setEnded(true);
    flow(exitLayer.current, slide.current, id, next < index, revealed.includes(cards[next].id));
    setIndex(next);
  }

  function advance() {
    if (building || paused || overlay !== null) return;
    if (shown) return go(index + 1);
    reveal();
  }

  // The same CSS timeline drives the graphics and the reveal beat. Pausing
  // freezes both. If motion is turned off mid-sequence there is no animationend.
  const skipMotion = useEffectEvent(() => {
    if (!reduced()) return;
    // A media change can remove a transition before animationstart fires.
    const layer = exitLayer.current;
    if (layer) {
      clearFlow(layer);
      layer.removeAttribute("data-quick");
      layer.removeAttribute("data-revisit");
    }
    setCelebrate(false);
    if (building) complete();
  });
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", skipMotion);
    return () => motion.removeEventListener("change", skipMotion);
  }, []);

  useEffect(() => {
    // Only the conclusion scrolls the page. Each new card has its own scroller.
    if (!ended) window.scrollTo({ top: 0, behavior: "instant" });
  }, [ended]);

  useEffect(() => {
    const card = slide.current;
    const active = document.activeElement;
    if (!card || (active !== document.body && !active?.closest(".story-nav"))) return;
    // Calling focus during the commit forces synchronous layout. Let the first
    // frame paint, and never steal focus if the user has already moved on.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (document.activeElement === active && card.isConnected) card.focus({ preventScroll: true });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [index, ended, shown]);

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
    if (ended || overlay !== null || event.altKey || event.ctrlKey || event.metaKey) return;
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
    credibility: "How well does the alibi hold up?",
    type: `What kind of cheater ${is}?`,
    spot: "Where does it happen?",
    partner: `Who ${is} cheating with?`,
    premium: "The full picture.",
    summary: "That’s a wrap.",
  };
  const copy = sceneCopy(story);
  const lines: Partial<Record<Card, string>> = {
    score: story.scoreLine, caught: story.caughtLine, credibility: story.credibilityLine,
    type: story.type.line, excuse: copy.reaction, spot: copy.payoff, partner: story.partner.line,
  };

  function hero() {
    switch (id) {
      case "intro": return <PhotoSpread photos={photos} />;
      case "score":
      case "caught":
      case "credibility":
        return <Stat value={story[id]} kind={id} guess={guesses[id]} phase={phase}
          predict={predict} reveal={reveal} />;
      case "excuse": return <div className="chat">
        <p className="bubble sent">who was that??</p>
        {shown ? <>
          <p className="bubble received">{copy.reply}</p>
          <p className="receipt">{copy.receipt}</p>
        </> : <button className="reply-trigger" type="button" onClick={reveal}>
          <span className="typing" aria-hidden="true">?<i /><i /><i /></span>
          {building ? "Typing…" : "Read the reply"}
        </button>}
      </div>;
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
          <LocationMap phase={phase} />
        </button>
        {shown ? <div className="destination">
          <strong>{copy.venue}</strong>
          {!!sources?.title.length && <div className="venue-sources">
            <PhotoLabels sources={sources.title} onOpen={setOverlay} />
          </div>}
          <dl>
            <div><dt>Name</dt><dd>{name}</dd></div>
            <div><dt>Time</dt><dd>{copy.time}</dd></div>
            <div><dt>Alibi</dt><dd>{copy.alibi}</dd>
              {!!sources?.alibi?.length && <dd className="alibi-sources">
                <PhotoLabels sources={sources.alibi} onOpen={setOverlay} />
              </dd>}
            </div>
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
    <main className="wrapped" data-slide={id} data-shown={shown} data-phase={phase} data-paused={paused || overlay !== null}
      data-long-name={!self && name.length > 16}>
      <div className="stage">
        <div className="ghosts" ref={exitLayer} aria-hidden="true" />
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
            {sources && <PhotoLabels sources={sources.line} onOpen={setOverlay} />}
            {id === "summary" && <div className="actions">
              <button type="button" className="pill" onClick={advance}>See everything &amp; share <ArrowRight size={18} /></button>
              <button type="button" className="pill ghost" onClick={replay}><RotateCcw size={18} /> Replay</button>
            </div>}
          </div>
          <div className="card-hero" aria-live="polite">
            {hero()}
            {sources && id !== "spot" && <PhotoLabels sources={sources.title} onOpen={setOverlay} />}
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
          <button type="button" className="story-share" aria-label="Share this story" onClick={() => setOverlay("share")}>
            <Share2 /><span>Share this story</span>
          </button>
          <button type="button" className="story-next" aria-label="Next" aria-disabled={building} onClick={advance}>
            <span>Next</span><ArrowRight />
          </button>
        </nav>
      </div>
    </main>
    {overlay === "share" && <StoryShare name={name} story={story} photos={photos}
      result={!shown || id === "intro" ? "intro" : result ? id : undefined}
      onDismiss={() => setOverlay(null)} />}
    {overlay && overlay !== "share" && <PhotoViewer source={overlay} file={photos[overlay.photo - 1]}
      onDismiss={() => setOverlay(null)} />}
  </>;
}
