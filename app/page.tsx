"use client";

import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, AudioLines, Camera, Clapperboard, Search, UserRound, VolumeX, X } from "lucide-react";
import { FlagArt, Wordmark } from "./artwork";
import Questionnaire, { emptyAnswers } from "./questionnaire";

const instructions = [
  { icon: UserRound, title: "Cast the lead", text: "Give your fictional character a first name." },
  { icon: Clapperboard, title: "Set the scene", text: "Build a profile, then pick what happens on the date." },
  { icon: Camera, title: "Try a photo card", text: "Pick a demo photo or skip straight to the story." },
];

export default function Home() {
  const [name, setName] = useState("");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState(emptyAnswers);
  const [sound, setSound] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const about = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);

  function playTone(frequency: number) {
    if (typeof AudioContext === "undefined") return;
    audio.current ??= new AudioContext();
    const context = audio.current;
    if (context.state === "suspended") void context.resume();
    const tone = context.createOscillator();
    const volume = context.createGain();
    const now = context.currentTime;
    tone.frequency.setValueAtTime(frequency, now);
    tone.frequency.exponentialRampToValueAtTime(frequency * 1.5, now + 0.09);
    volume.gain.setValueAtTime(0.08, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.17);
  }

  function toggleSound() {
    if (!sound) playTone(440);
    setSound(!sound);
  }

  function exit(clear: boolean) {
    if (clear) {
      setAnswers(emptyAnswers);
      setName("");
    }
    setStarted(false);
    requestAnimationFrame(() => field.current?.focus());
  }

  const soundButton = (
    <button className="circle" type="button" onClick={toggleSound} aria-label="Sound effects"
      aria-pressed={sound} title={sound ? "Mute sounds" : "Enable sounds"}>
      {sound ? <AudioLines /> : <VolumeX />}
    </button>
  );

  if (started) {
    return (
      <Questionnaire
        name={name.trim()}
        answers={answers}
        setAnswers={setAnswers}
        onExit={exit}
        soundButton={soundButton}
        onSound={sound ? playTone : undefined}
      />
    );
  }

  return (
    <main className="landing">
      <header className="topbar bounds">
        <Wordmark />
        <nav aria-label="Main">
          <a href="#how">How it works</a>
          <button type="button" onClick={() => about.current?.showModal()}>About</button>
          {soundButton}
        </nav>
      </header>
      <section className="hero bounds" aria-labelledby="headline">
        <div className="pitch">
          <h1 id="headline">
            <span>Everyone’s</span>{" "}
            <span>got a
              <svg className="doodle" viewBox="0 0 182 84" aria-hidden="true">
                <path d="M5 64C41 12 100 4 105 29c5 34-55 56-50 27 6-34 94-26 119 8m-33-1 35 4-11-34" />
              </svg>
            </span>{" "}
            <span>red flag.</span>
          </h1>
          <p>Write a fictional date. Get a very dramatic <strong>Cheater Wrapped.</strong></p>
        </div>
        <FlagArt />
        <form className="search-card" onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            field.current?.focus();
            return;
          }
          if (sound) playTone(330);
          setStarted(true);
        }}>
          <label htmlFor="person">Name your character</label>
          <div className="search">
            <Search aria-hidden="true" />
            <input ref={field} id="person" autoComplete="off" enterKeyHint="go"
              placeholder="Enter a fictional first name..." maxLength={60} required
              pattern={".*\\S.*"} title="Enter a first name"
              value={name} onChange={(event) => {
                setName(event.target.value);
                setAnswers(emptyAnswers);
              }} />
            <button type="submit" className="go" aria-label="Start questionnaire">
              <ArrowRight />
            </button>
          </div>
        </form>
      </section>
      <section id="how" className="how">
        <div className="bounds">
          <h2>How it works</h2>
          <div className="pitch-copy">
            <div className="premise">
              <p>Can a mirror selfie predict the future of a relationship? <strong>No.</strong></p>
              <p>Can it get its own awards ceremony? Absolutely.</p>
            </div>
            <div className="method">
              <p>Pick a demo shot for the <strong>Photo edition</strong>. We give style points for things you can see, like dramatic lighting or a red jacket.</p>
              <p>In the <strong>Fictional storyline</strong>, you direct a first date. Your choices and a random bonus set the Cheater Index.</p>
              <p className="baseline">It’s a game. Photos never affect the story or predict anyone’s behaviour.</p>
            </div>
          </div>
          <ol>
            {instructions.map(({ icon: Icon, title, text }) => (
              <li key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
          <button className="pill" onClick={() => field.current?.focus()}>Get started <ArrowUpRight /></button>
        </div>
      </section>
      <footer className="bounds">
        <Wordmark />
        <p>Don’t get your hopes up.</p>
      </footer>
      <dialog ref={about} aria-labelledby="about-title">
        <button className="circle close" aria-label="Close" onClick={() => about.current?.close()}><X /></button>
        <h2 id="about-title">The Red Flag</h2>
        <p>This is a fictional dating game. Your answers stay in this tab. Starting over clears them.</p>
        <p>Photo cards describe visible details. When vision is enabled, approved pictures go to OpenAI. You can skip photos entirely.</p>
      </dialog>
    </main>
  );
}
