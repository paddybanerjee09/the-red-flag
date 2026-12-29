import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, CheckCheck, Eye, Heart, LockKeyhole, MailOpen, Pause, Play,
  RotateCcw, Share2, Sparkles, UserRoundSearch, X,
} from "lucide-react";
import { Sticker, Wordmark } from "./artwork";
import EndScreen, { StoryShare } from "./endscreen";
import { PlaybackPortraits } from "./portrait";
import { Evidence, PhotoViewer } from "./PhotoViewer";
import { Breakdown, Comparison, Demand } from "./StoryCharts";
import { clockText, cited, resultRows, type Result, type ResultID } from "./results";
import { renderText, type Story } from "./story";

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

type Card = ResultID | "summary";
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

function Scenery({ card, word }: { card: Card; word: string }) {
  // Bound the width of the moving text layer, even for long card names.
  const repeats = Math.ceil(36 / (word.length + 3));
  const line = (word + "  ✦  ").repeat(repeats);
  return <div className="scenery" aria-hidden="true">
    <i className="blob one" /><i className="blob two" /><i className="blob three" />
    <div className="marquee" key={card}><span style={{ animationDuration: repeats * 40 / 6 + "s" }}>{line}{line}</span></div>
  </div>;
}

function Burst() {
  return <svg className="burst" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M100 0l14 38 35-21-8 40 40-6-27 31 37 18-38 13 26 32-41-2 9 40-34-23-13 39-13-39-34 23 9-40-41 2 26-32-38-13 37-18-27-31 40 6-8-40 35 21z" />
  </svg>;
}

function Stat({ value, kind, phase, guess, predict, reveal }: {
  value: number; kind: "score" | "caught"; phase: Phase; guess?: number;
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
    <div className="estimate" role="group" aria-label="Estimate the result">
      <p>{phase === "building" ? "Comparing estimates…" : "Estimate the range or tap to reveal"}</p>
      {estimates.map((range, i) => <button key={range} type="button" data-selected={guess === i}
        onClick={() => predict(i)}>{range}{kind === "caught" && "%"}</button>)}
    </div>
  </>;
}


function Summary({ rows, possessive }: { rows: Result[]; possessive: string }) {
  return <div className="poster">
    <div className="poster-head"><Wordmark /><Sticker /></div>
    <p className="poster-title">{possessive} Cheater Wrapped</p>
    <dl>
      {rows.map(row => <div key={row.id} className={"result-" + row.id}>
        <dt>{row.label}</dt><dd>{row.value}</dd>
      </div>)}
    </dl>
  </div>;
}

export default function Wrapped(props: Props) {
  return <PlaybackPortraits><Player {...props} /></PlaybackPortraits>;
}

function Player({ story, name, self, profile, soundButton, onSound, onClose, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const [overlay, setOverlay] = useState<"share" | number | null>(null);
  const [revealed, setRevealed] = useState<Card[]>([]);
  const [building, setBuilding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [secondClue, setSecondClue] = useState(false);
  const [slice, setSlice] = useState(0);
  const [guesses, setGuesses] = useState<Partial<Record<Card, number>>>({});
  const slide = useRef<HTMLElement>(null);
  const exitLayer = useRef<HTMLDivElement>(null);
  const hold = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const rows = resultRows(story);
  const row = rows.at(index);
  const id: Card = row?.id ?? "summary";
  const label = row?.label ?? "Summary";
  const shown = !row || revealed.includes(id);
  const phase: Phase = shown ? "revealed" : building ? "building" : "hidden";
  const frozen = paused || holding || overlay !== null;
  const t = (text: string) => renderText(text, story.quiz);
  const possessive = t("{Their}");
  const evidence = { story, photos: profile.photos, onOpen: setOverlay };

  function replay() {
    onSound?.(220);
    setEnded(false);
    setRevealed([]);
    setGuesses({});
    setSecondClue(false);
    setSlice(0);
    setPaused(false);
    flow(exitLayer.current, slide.current, id, true, false);
    setIndex(0);
  }

  function complete() {
    setBuilding(false);
    setRevealed(current => [...current, id]);
    onSound?.(id === "score" || id === "caught" ? 95 : 660);
  }

  function reveal() {
    if (shown || building || frozen) return;
    if (id === "partner" && !secondClue) {
      onSound?.(450);
      setSecondClue(true);
      return;
    }
    if (reduced()) return complete();
    onSound?.(240);
    setBuilding(true);
  }

  function predict(guess: number) {
    if (phase !== "hidden" || frozen) return;
    setGuesses({ ...guesses, [id]: guess });
    reveal();
  }

  function go(next: number) {
    if (next < 0 || frozen) return;
    if (building) {
      if (next >= index) return;
      setBuilding(false);
    }
    onSound?.(next < index ? 220 : 330 + next * 35);
    if (next > rows.length) return setEnded(true);
    const destination = rows.at(next)?.id;
    flow(exitLayer.current, slide.current, id, next < index, !!destination && revealed.includes(destination));
    setIndex(next);
  }

  function advance() {
    if (building || frozen) return;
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
    setHolding(false);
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


  function deck() {
    return shown ? <>
      <div className="emblem" aria-hidden="true"><Burst /><Sparkles /></div>
      <p className="title">{row?.value}</p>
    </> : <button type="button" className="deck" onClick={reveal}>
      <span><Heart /><b>?</b><Heart /></span>Turn the card
    </button>;
  }

  function hero() {
    if (!row) return <Summary rows={rows} possessive={possessive} />;
    if (id === "score" || (id === "caught" && story.branch === "high")) {
      return <Stat value={id === "caught" && story.branch === "high" ? story.caught : story.score}
        kind={id} guess={guesses[id]} phase={building && story.branch === "low" ? "revealed" : phase}
        predict={predict} reveal={reveal} />;
    }
    if (id === "type" || id === "archetype") return deck();
    if (story.branch === "high") {
      switch (id) {
        case "excuse": return <div className="chat">
          <p className="bubble sent">Where are you?</p>
          {phase === "hidden" ? <button className="reply-trigger" type="button" onClick={reveal}>
            <span className="redacted" aria-hidden="true"><i /><i /><i /></span>
            <span>tap to reveal</span>
          </button> : <>
            <p className="bubble received" data-long={row.value.length > 72}>{row.value}</p>
            {shown && <p className="receipt"><CheckCheck /> Read {clockText(story.readTime)}</p>}
          </>}
        </div>;
        case "credibility": return <div className="alibi">
          <q>{t(story.excuse.text)}</q>
          <p>{t(story.alibi.text)}</p>
          {shown ? <strong>{story.credibility}%</strong> :
            <button type="button" onClick={reveal}>Check alibi</button>}
        </div>;
        case "partner": return <>
          {shown ? <p className="title">{row.value}</p> :
            <button type="button" className="dossier" onClick={reveal}>
              <UserRoundSearch aria-hidden="true" /><b>{secondClue ? "Reveal match" : "Unseal second clue"}</b>
            </button>}
        </>;
      }
    } else {
      switch (id) {
        case "comparison": return <Comparison story={story} shown={shown} reveal={reveal} />;
        case "invitations": return <div className="ticket">
          <span>RSVP <MailOpen aria-hidden="true" /> Class social</span>
          {shown ? <strong>{story.invitations}<small>{story.invitations === 1 ? "invitation" : "invitations"}</small></strong>
            : <button type="button" onClick={reveal}><LockKeyhole />Check guest list</button>}
          <b>{shown ? story.invitations === 0 ? "Off list" : "On file" : "Pending"}</b>
        </div>;
        case "breakdown": return <Breakdown story={story} shown={shown} reveal={reveal} selected={slice}
          onSelect={i => { setSlice(i); onSound?.(310 + i * 55); }} />;
        case "demand": return <Demand {...evidence} story={story} shown={shown} drawing={building} reveal={reveal} />;
      }
    }
  }

  // Each partial reveal gets only the evidence already mentioned. A two-frame
  // contrast appears together. Expanding either frame pauses the same timeline.
  function copy() {
    if (!row) return <div className="actions">
      <button type="button" className="pill" onClick={advance}>See everything <ArrowRight size={18} /></button>
      <button type="button" className="pill ghost" onClick={replay}><RotateCcw size={18} /> Replay</button>
    </div>;

    if (story.branch === "low") {
      if (id === "score" && (building || shown)) return <>
        <p className="line compliment">{self ? "Congratulations. You’re among the most faithful people we’ve assessed."
          : t("Congratulations. {Name} is among the most faithful people we’ve assessed.")}</p>
        {shown && <><strong className="turn">We figured out why.</strong>
          <p className="line">{row.line}</p><Evidence {...evidence} numbers={row.photos} /></>}
      </>;
      if (id === "breakdown" && shown) {
        const part = story.breakdown[slice];
        return <div className="explanation" key={slice}>
          <p className="line"><strong>{t(part.label)} · {part.percent}%</strong> {t(part.line.text)}</p>
          <Evidence {...evidence} numbers={part.line.photos} />
        </div>;
      }
      if (id === "demand" && shown) return <>
        <p className="line">{row.line}</p>
        {row.photos.length > 1 && <Evidence {...evidence} numbers={row.photos} />}
      </>;
    } else {
      if (id === "partner") return <>
        <p className="line">{t(story.clue.text)}</p>
        {secondClue && <p className="line">{t(story.secondClue.text)}</p>}
        {shown && <p className="line payoff">{t(story.partner.line.text)}</p>}
        <Evidence {...evidence} numbers={shown ? row.photos :
          secondClue ? cited(story.clue, story.secondClue) : story.clue.photos} />
      </>;
      if (id === "caught") return <>
        <p className="line">{t(story.giveaway.text)}</p>
        {shown && <p className="line payoff">{t(story.caughtLine.text)}</p>}
        <Evidence {...evidence} numbers={shown ? row.photos : story.giveaway.photos} />
      </>;
      if (id === "credibility") return <>
        {shown && <p className="line">{t(story.credibilityLine.text)}</p>}
        <Evidence {...evidence} numbers={shown ? row.photos : cited(story.excuse, story.alibi)} />
      </>;
      if (id === "excuse" && (building || shown)) return <>
        {shown && <p className="line">{t(story.reaction.text)}</p>}
        <Evidence {...evidence} numbers={shown ? row.photos : story.excuse.photos} />
      </>;
    }

    return shown && <>
      <p className="line">{row.line}</p>
      <Evidence {...evidence} numbers={row.photos} />
    </>;
  }

  return <>
    <main className="wrapped" data-slide={id} data-shown={shown} data-phase={phase}
      data-paused={frozen} data-long-name={!self && name.length > 16}
      data-compliment={id === "score" && building && story.branch === "low"}>
      <div className="stage">
        <div className="ghosts" ref={exitLayer} aria-hidden="true" />
        <Scenery card={id} word={label.toUpperCase()} />
        <header className="story-bar">
          <div className="tools">
            <button type="button" className="circle" aria-label="Close Wrapped" title="Close Wrapped" onClick={onClose}><X /></button>
            {soundButton}
            <button type="button" className="circle" aria-label={paused ? "Resume" : "Pause"} aria-pressed={paused}
              onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</button>
          </div>
          <button type="button" className="story-share" aria-label="Share this story" aria-haspopup="dialog"
            onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOverlay("share"); }}>
            <Share2 size={18} /> Share
          </button>
        </header>
        <section key={id} ref={slide} tabIndex={-1} className={"card card-" + id}
          aria-roledescription="slide" aria-label={label}
          onPointerDown={event => {
            held.current = false;
            swipe.current = event.isPrimary && !(event.target as Element).closest("button")
              ? { x: event.clientX, y: event.clientY } : null;
            if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button") || reduced()) return;
            hold.current = window.setTimeout(() => { held.current = true; setHolding(true); }, 300);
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
            else advance();
          }}>
          <div className="card-copy">
            <p className="kicker">{row ? label : possessive + " Cheater Wrapped"}</p>
            <h2 className="prompt"><Words text={row?.question ?? "That’s a wrap."} /></h2>
            <div className="story-writing" aria-live="polite">{copy()}</div>
          </div>
          <div className="card-hero" aria-live="polite">{hero()}</div>
          {building && <span className="reveal-beat" aria-hidden="true" onAnimationEnd={complete} />}
        </section>
        {(paused || holding) && <span className="hold-note" role="status">Paused</span>}
        <nav className="story-nav" aria-label="Story">
          <button type="button" aria-label="Previous" disabled={index === 0 || frozen} onClick={() => go(index - 1)}>
            <ArrowLeft /><span>Previous</span>
          </button>
          <button type="button" className="story-next" aria-label="Next" aria-disabled={building || frozen} onClick={advance}>
            <span>{shown ? "Next" : id === "partner" && !secondClue ? "Next clue" : "Reveal"}</span>
            <ArrowRight />
          </button>
        </nav>
      </div>
    </main>
    {overlay === "share" && <StoryShare name={name} story={story} photos={profile.photos}
      result={shown ? id : "cover"} onDismiss={() => setOverlay(null)} />}
    {typeof overlay === "number" && <PhotoViewer story={story} photo={overlay} file={profile.photos[overlay - 1]}
      onDismiss={() => setOverlay(null)} />}
  </>;
}
