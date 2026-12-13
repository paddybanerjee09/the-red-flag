import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Beer, BookOpen, Briefcase, Eye, Heart, LockKeyhole, MapPin, Moon, Music,
  PartyPopper, Plane, RotateCcw, Sparkles, Wine, X,
} from "lucide-react";
import { Wordmark } from "./artwork";
import EndScreen from "./endscreen";
import { Portrait } from "./portrait";
import { premium, type Spot, type Story } from "./story";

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

const spotIcons: Record<Spot, typeof Plane> = {
  vacation: Plane, work: Briefcase, bar: Wine, ex: Moon, party: PartyPopper, club: Music, frat: Beer, library: BookOpen, custom: MapPin,
};

type Slide = {
  id: string;
  label: string;
  kicker: string;
  heading: ReactNode;
  decor?: ReactNode;
  hero?: ReactNode;
  teaser?: ReactNode;
  details?: ReactNode;
  reveal?: boolean;
};

function Mystery({ label, inline, onReveal }: { label: string; inline?: boolean; onReveal: () => void }) {
  return (
    <button type="button" className={"mystery" + (inline ? " inline" : "")} onClick={onReveal}>
      {!inline && <span className="mystery-mark" aria-hidden="true">?</span>}
      <span className="mystery-label">{label}</span>
    </button>
  );
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(() => (reduced() ? value : 0));

  useEffect(() => {
    if (reduced()) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1300) - 1;
      // Ease out with a slight overshoot, then settle on the value.
      const eased = 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
      setShown(Math.min(100, Math.round(value * eased)));
      if (t < 0) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{shown}{suffix}</>;
}

function Repeat({ text }: { text: string }) {
  return (
    <div className="repeat" aria-hidden="true">
      {Array.from({ length: 7 }, (_, row) => <span key={row}>{(text + " ✦ ").repeat(4)}</span>)}
    </div>
  );
}

function Burst() {
  return (
    <svg className="burst" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M100 0l14 38 35-21-8 40 40-6-27 31 37 18-38 13 26 32-41-2 9 40-34-23-13 39-13-39-34 23 9-40-41 2 26-32-38-13 37-18-27-31 40 6-8-40 35 21z" />
    </svg>
  );
}

export default function Wrapped({ story, name, self, profile, soundButton, onSound, onClose, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [locked, setLocked] = useState("");
  const nextButton = useRef<HTMLButtonElement>(null);
  const endButton = useRef<HTMLButtonElement>(null);
  const photo = profile.photos[0];
  const SpotIcon = spotIcons[story.spot.id];
  const subject = self ? "you" : name;
  const possessive = self ? "Your" : name + "’s";

  function finish() {
    onSound?.(620);
    setEnded(true);
  }

  function replay() {
    onSound?.(220);
    setRevealed([]);
    setIndex(0);
  }

  function reveal() {
    onSound?.(720);
    setRevealed((current) => {
      const next = [...current];
      next[index] = true;
      return next;
    });
  }

  const is = self ? "are you" : "is " + name;
  const percentHero = (value: number, extra?: ReactNode) => (
    <>
      <p className={value >= 100 ? "number wide" : "number"} aria-label={value + " percent"}><CountUp value={value} suffix="%" /></p>
      {extra}
    </>
  );

  // Each card: a question up front, then the answer once revealed. Cards
  // without `reveal` show everything straight away.
  const slides: Slide[] = [
    {
      id: "intro", label: "Intro",
      decor: <Repeat text="RED FLAG" />,
      kicker: "Cheater Wrapped",
      heading: <span className="opener"><span>So, {subject}…</span><span>We have a lot to unpack.</span></span>,
    },
    {
      id: "score", label: "Cheater Score", reveal: true,
      decor: <Burst />,
      kicker: "Cheater Score",
      heading: <>How likely {is} to cheat?</>,
      hero: <>
        <p className="number" aria-label={story.score + " out of 100"}><CountUp value={story.score} /></p>
        <p className="out-of" aria-hidden="true">/ 100</p>
      </>,
      details: <p className="line">{story.scoreLine}</p>,
    },
    {
      id: "excuse", label: "The excuse", reveal: true,
      kicker: "The excuse",
      heading: <>What’s {self ? "your" : name + "’s"} go-to excuse?</>,
      teaser: <div className="chat">
        <p className="bubble sent">who was that??</p>
        <div className="typing" aria-hidden="true"><i /><i /><i /></div>
        <Mystery inline label="Read the reply" onReveal={reveal} />
      </div>,
      hero: <div className="chat">
        <p className="bubble sent">who was that??</p>
        <p className="bubble received">“{story.excuse}”</p>
        <p className="receipt">Read 2:14 a.m.</p>
      </div>,
    },
    {
      id: "caught", label: "Getting caught", reveal: true,
      kicker: "Getting caught",
      heading: <>How likely {is} to get caught?</>,
      hero: percentHero(story.caught, <div className="meter" aria-hidden="true"><i style={{ width: story.caught + "%" }} /></div>),
      details: <p className="line">{story.caughtLine}</p>,
    },
    {
      id: "lavender", label: "Lavender relationship", reveal: true,
      decor: <svg className="rings" viewBox="0 0 220 140" aria-hidden="true">
        <circle cx="78" cy="70" r="58" /><circle cx="142" cy="70" r="58" />
      </svg>,
      kicker: "Lavender relationship probability",
      heading: <>{self ? "Are you" : "Is " + name} in a lavender relationship?</>,
      hero: percentHero(story.lavender),
      details: <p className="line">{story.lavenderLine}</p>,
    },
    {
      id: "type", label: "Cheater type", reveal: true,
      decor: <Repeat text={story.type.title.replace("The ", "").toUpperCase()} />,
      kicker: "Cheater type",
      heading: <>What kind of cheater {is}?</>,
      hero: <>
        <div className="emblem" aria-hidden="true"><Burst /><Sparkles /></div>
        <p className="title">{story.type.title}.</p>
      </>,
      details: <p className="line">{story.type.line}</p>,
    },
    {
      id: "spot", label: "Cheat where", reveal: true,
      kicker: "Cheat where?",
      heading: <>Where does it happen?</>,
      hero: <div className="pass">
        <div className="pass-head"><span>Location check-in</span><SpotIcon aria-hidden="true" /></div>
        <div className="spot-place"><SpotIcon aria-hidden="true" /><strong>{story.spot.place}</strong></div>
        <dl>
          <div><dt>Name</dt><dd>{name}</dd></div>
          <div><dt>Time</dt><dd>{story.spot.time}</dd></div>
          <div><dt>Alibi</dt><dd>{story.spot.alibi}</dd></div>
          <div><dt>Status</dt><dd>Checked in</dd></div>
        </dl>
      </div>,
      details: <p className="line">{story.spot.line}</p>,
    },
    {
      id: "partner", label: "Cheating with", reveal: true,
      decor: <div className="stickers" aria-hidden="true"><Heart /><Eye /><Sparkles /><Heart /></div>,
      kicker: "Cheating with",
      heading: <>Who {self ? "are you" : "is " + name} cheating with?</>,
      hero: <p className="title">{story.partner.title}.</p>,
      details: <p className="line">{story.partner.line}</p>,
    },
    {
      id: "premium", label: "Premium",
      kicker: "Premium",
      heading: <>The full picture.</>,
      hero: <ul className="locked">
        {premium.map((item) => (
          <li key={item.id}>
            <LockKeyhole aria-hidden="true" />
            <div>
              <strong>{item.title}</strong>
              <span className="blurred" aria-hidden="true"><i /><i /><i /></span>
              <span className="visually-hidden">Locked</span>
            </div>
          </li>
        ))}
      </ul>,
      details: <>
        <button type="button" className="pill" onClick={() => setLocked("Premium is coming soon.")}>
          <LockKeyhole size={18} /> Unlock with Premium
        </button>
        <p className="locked-note" role="status">{locked}</p>
      </>,
    },
    {
      id: "summary", label: "Summary",
      kicker: possessive + " Cheater Wrapped",
      heading: <>That’s a wrap.</>,
      hero: <div className="poster">
        <div className="poster-head">
          <Wordmark />
          {photo && <div className="avatar"><Portrait file={photo} /></div>}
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
      </div>,
      details: <div className="actions">
        <button type="button" ref={endButton} className="pill" onClick={finish}>
          See everything &amp; share <ArrowRight size={18} />
        </button>
        <button type="button" className="pill ghost" onClick={replay}><RotateCcw size={18} /> Replay</button>
      </div>,
    },
  ];

  const last = slides.length - 1;
  const slide = slides[index];
  const shown = !slide.reveal || !!revealed[index];

  // Forward means reveal first, then move on.
  function advance() {
    if (shown) go(index + 1);
    else reveal();
  }

  function go(next: number) {
    if (next < 0) return;
    if (next > last) return finish();
    onSound?.(next < index ? 220 : 330 + next * 40);
    setIndex(next);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Rescue focus when its control unmounts or disables, e.g. Next on the last card.
  useEffect(() => {
    const active = document.activeElement;
    if (active && active !== document.body && !(active as HTMLButtonElement).disabled) return;
    (index === last ? endButton : nextButton).current?.focus({ preventScroll: true });
  }, [index, last, shown]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (ended) return;
    const onControl = event.target instanceof Element && event.target.closest("button, a, input");
    if (event.key === "ArrowRight" || (event.key === " " && !onControl)) {
      event.preventDefault();
      advance();
    }
    else if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === "Escape") onClose();
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (ended) {
    return (
      <EndScreen story={story} name={name} self={self} profile={profile} soundButton={soundButton}
        onClose={onClose} onRestart={onRestart}
        onReplay={() => {
          setRevealed([]);
          setIndex(0);
          setEnded(false);
        }} />
    );
  }

  return (
    <main className="wrapped" data-slide={slide.id} data-shown={shown}>
      <div className="stage" onClick={(event) => {
        if ((event.target as Element).closest("button, a, dialog")) return;
        const { left, width } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left + width * 0.3) go(index - 1);
        else advance();
      }}>
        <header className="story-bar">
          <div className="segments" role="progressbar" aria-label="Story progress"
            aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1}
            aria-valuetext={`${index + 1} of ${slides.length}: ${slide.label}`}>
            {slides.map((item, position) => <i key={item.id} data-done={position <= index} />)}
          </div>
          <div className="tools">
            {soundButton}
            <button type="button" className="circle" aria-label="Close Wrapped" title="Close Wrapped" onClick={onClose}><X /></button>
          </div>
        </header>
        <section key={index} className={"card card-" + slide.id}
          aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}>
          {slide.decor}
          <div className="card-copy">
            <p className="kicker">{slide.kicker}</p>
            <h2 className="prompt">{slide.heading}</h2>
            {shown && slide.details && <div className="details">{slide.details}</div>}
          </div>
          {(slide.hero || slide.reveal) && (
            <div className="card-hero" data-shown={shown} aria-live="polite">
              {shown ? slide.hero : slide.teaser ?? <Mystery label="Tap to reveal" onReveal={reveal} />}
            </div>
          )}
        </section>
        <nav className="story-nav" aria-label="Story">
          <button type="button" className="circle" aria-label="Previous" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft /></button>
          <span aria-hidden="true">{index + 1} / {slides.length}</span>
          <button type="button" ref={nextButton} className="circle" aria-label={!shown ? "Reveal" : index === last ? "See everything" : "Next"} onClick={advance}><ArrowRight /></button>
        </nav>
      </div>
    </main>
  );
}
