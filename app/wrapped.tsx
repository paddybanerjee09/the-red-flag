import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Eye, Heart, Plane, RotateCcw, Sparkles, X } from "lucide-react";
import { Wordmark } from "./artwork";
import EndScreen from "./endscreen";
import { Portrait } from "./portrait";
import type { Story } from "./story";

type Props = {
  story: Story;
  name: string;
  self: boolean;
  profile: { age: string; gender: string; relationship: string; photos: File[] };
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
  onClose: () => void;
  onRestart: () => void;
};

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
  const nextButton = useRef<HTMLButtonElement>(null);
  const endButton = useRef<HTMLButtonElement>(null);
  const photo = profile.photos[0];
  const subject = self ? "you" : name;
  const possessive = self ? "Your" : name + "’s";

  function finish() {
    onSound?.(620);
    setEnded(true);
  }

  function replay() {
    onSound?.(220);
    setIndex(0);
  }

  const slides: { id: string; label: string; content: ReactNode }[] = [
    {
      id: "intro", label: "Intro",
      content: <>
        <Repeat text="RED FLAG" />
        <p className="kicker">Cheater Wrapped</p>
        <h2 className="opener"><span>So, {subject}…</span><span>We have a lot to unpack.</span></h2>
      </>,
    },
    {
      id: "score", label: "Cheater Score",
      content: <>
        <Burst />
        <p className="kicker">{possessive} Cheater Score</p>
        <p className="number" aria-label={story.score + " out of 100"}><CountUp value={story.score} /></p>
        <p className="out-of" aria-hidden="true">/ 100</p>
        <h2 className="caption">How likely {self ? "you are" : name + " is"} to cheat</h2>
        <p className="line">{story.scoreLine}</p>
      </>,
    },
    {
      id: "excuse", label: "The excuse",
      content: <>
        <p className="kicker">{possessive} go-to excuse</p>
        <div className="chat">
          <p className="bubble sent">who was that??</p>
          <div className="typing" aria-hidden="true"><i /><i /><i /></div>
          <h2 className="bubble received">“{story.excuse}”</h2>
          <p className="receipt">Read 2:14 a.m.</p>
        </div>
      </>,
    },
    {
      id: "caught", label: "Getting caught",
      content: <>
        <p className="kicker">Odds of getting caught</p>
        <p className="number" aria-label={story.caught + " percent"}><CountUp value={story.caught} suffix="%" /></p>
        <div className="meter" aria-hidden="true"><i style={{ width: story.caught + "%" }} /></div>
        <h2 className="caption">How likely {self ? "you are" : name + " is"} to get caught</h2>
        <p className="line">{story.caughtLine}</p>
      </>,
    },
    {
      id: "type", label: "Cheater type",
      content: <>
        <Repeat text={story.type.title.replace("The ", "").toUpperCase()} />
        <p className="kicker">What kind of cheater {self ? "are you" : "is " + name}?</p>
        <div className="emblem" aria-hidden="true"><Burst /><Sparkles /></div>
        <h2 className="title">{story.type.title}.</h2>
        <p className="line">{story.type.line}</p>
      </>,
    },
    {
      id: "vacation", label: "Cheating on vacation",
      content: <>
        <p className="kicker">Cheating on vacation</p>
        <div className="pass">
          <div className="pass-head"><span>Boarding pass</span><Plane aria-hidden="true" /></div>
          <div className="route">
            <div><small>From</small><strong>HOME</strong></div>
            <Plane aria-hidden="true" />
            <div><small>To</small><strong>{story.vacation.code}</strong></div>
          </div>
          <dl>
            <div><dt>Passenger</dt><dd>{name}</dd></div>
            <div><dt>Destination</dt><dd>{story.vacation.city}</dd></div>
            <div><dt>Reason for travel</dt><dd>{story.vacation.reason}</dd></div>
            <div><dt>Seat</dt><dd>{story.vacation.seat}</dd></div>
          </dl>
        </div>
        <p className="line">{story.vacation.line}</p>
      </>,
    },
    {
      id: "partner", label: "Cheating with",
      content: <>
        <div className="stickers" aria-hidden="true"><Heart /><Eye /><Sparkles /><Heart /></div>
        <p className="kicker">Cheating with</p>
        <h2 className="title">{story.partner.title}.</h2>
        <p className="line">{story.partner.line}</p>
      </>,
    },
    {
      id: "summary", label: "Summary",
      content: <>
        <div className="poster">
          <div className="poster-head">
            <Wordmark />
            {photo && <div className="avatar"><Portrait file={photo} /></div>}
          </div>
          <h2>{possessive} Cheater Wrapped</h2>
          <dl>
            <div className="big"><dt>Cheater Score</dt><dd>{story.score}<small>/100</small></dd></div>
            <div className="big"><dt>Getting caught</dt><dd>{story.caught}<small>%</small></dd></div>
            <div><dt>Type</dt><dd>{story.type.title}</dd></div>
            <div><dt>Cheating with</dt><dd>{story.partner.title}</dd></div>
            <div><dt>Excuse</dt><dd>“{story.excuse}”</dd></div>
            <div><dt>Getaway</dt><dd>{story.vacation.city}</dd></div>
          </dl>
          <p className="slogan">Don’t get your hopes up.</p>
        </div>
        <div className="actions">
          <button type="button" ref={endButton} className="pill" onClick={finish}>
            See everything &amp; share <ArrowRight size={18} />
          </button>
          <button type="button" className="pill ghost" onClick={replay}><RotateCcw size={18} /> Replay</button>
        </div>
      </>,
    },
  ];

  const last = slides.length - 1;
  const slide = slides[index];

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
  }, [index, last]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (ended) return;
    if (event.key === "ArrowRight") go(index + 1);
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
          setIndex(0);
          setEnded(false);
        }} />
    );
  }

  return (
    <main className="wrapped" data-slide={slide.id}>
      <div className="stage" onClick={(event) => {
        if ((event.target as Element).closest("button, a, dialog")) return;
        const { left, width } = event.currentTarget.getBoundingClientRect();
        go(event.clientX < left + width * 0.3 ? index - 1 : index + 1);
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
          {slide.content}
        </section>
        <nav className="story-nav" aria-label="Story">
          <button type="button" className="circle" aria-label="Previous" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft /></button>
          <span aria-hidden="true">{index + 1} / {slides.length}</span>
          <button type="button" ref={nextButton} className="circle" aria-label={index === last ? "See everything" : "Next"} onClick={() => go(index + 1)}><ArrowRight /></button>
        </nav>
      </div>
    </main>
  );
}
