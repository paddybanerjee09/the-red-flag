"use client";

import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, AudioLines, CalendarDays, Heart, ScanFace, Search, VolumeX, X } from "lucide-react";
import { FlagArt, Wordmark } from "./artwork";
import Questionnaire, { emptyAnswers } from "./questionnaire";

const instructions = [
  { icon: CalendarDays, title: "Start with a name", text: "Enter a first name, then age and birthday. The birth date establishes the zodiac sign." },
  { icon: Heart, title: "Define the relationship", text: "Tell us their gender, who they’re attracted to and how you know them." },
  { icon: ScanFace, title: "Review the details", text: "Take or upload one to five photos. Wrapped opens as soon as the analysis is complete." },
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
          <p>Turn your suspicions into a personalized <strong>Cheater Wrapped.</strong></p>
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
          <label htmlFor="person">Expose a Cheater</label>
          <div className="search">
            <Search aria-hidden="true" />
            <input ref={field} id="person" autoComplete="off" enterKeyHint="go"
              placeholder="Enter their first name..." maxLength={60} required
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
          <section className="pitch-copy" aria-labelledby="proposal">
            <div className="premise">
              <h3 id="proposal">Research proposal</h3>
              <p>
                Dating apps let you filter by age, height, distance, and occupation,
                but not what really matters: <strong>Loyalty.</strong>
              </p>
              <p>
                AI can now tell you if your partner is looking elsewhere online,
                but can it tell you <strong>in advance?</strong>
              </p>
            </div>
            <div className="method">
              <p>
                Yes it can. The Red Flag uses <strong>advanced computer vision</strong> to
                estimate the likelihood of infidelity using photos of your intended
                subject, whether it be a prospective partner, or even yourself.
              </p>
              <p>
                Our model evaluates <strong>facial features and posture</strong>, controlling
                for lighting and angles, to give an insight into the psychology of
                the person behind the lens.
              </p>
              <p>
                We run a <strong>2-step inference analysis</strong>, using research from
                the DSM-5 and other reputable sources to see what traits correlate
                with pro/anti cheating behaviours along with what physical indicators
                can predict them.
              </p>
              <p className="baseline"><strong>Mirror selfies</strong> are assessed against a separate baseline.</p>
            </div>
          </section>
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
        <p>At least one photo is required. Selected photos stay in this tab until submission. Google Gemini describes visible details in submitted photos.</p>
        <p>Gemini prepares Wrapped using the photo findings, framing, brightness, face and pose counts, age range, zodiac sign, gender, attraction and relationship. Your name, exact birthday and landmark coordinates stay on this device.</p>
        <p>Review the share card before exporting. The name is included by default. Adding a photo is optional.</p>
        <p>Starting over clears your answers from this tab.</p>
      </dialog>
    </main>
  );
}
