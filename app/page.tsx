"use client";

import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, AudioLines, CalendarDays, Heart, ScanFace, Search, VolumeX, X } from "lucide-react";
import { FlagArt, Wordmark } from "./artwork";
import { AgeGate } from "./AgeGate";
import { isLoopback } from "./photoRequests";
import { localNotice } from "./PhotoStep";
import Questionnaire, { emptyAnswers } from "./questionnaire";

const instructions = [
  { icon: CalendarDays, title: "Start with a name", text: "Enter a first name and age in whole years." },
  { icon: Heart, title: "Define the relationship", text: "Tell us their gender, who they’re attracted to and how you know them." },
  { icon: ScanFace, title: "Review the details", text: "Take or select one to five photos. Preview them in this browser." },
];

export default function Home() {
  const [name, setName] = useState("");
  const [screen, setScreen] = useState<"home" | "questionnaire" | "restricted">("home");
  const [answers, setAnswers] = useState(emptyAnswers);
  const [sound, setSound] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const about = useRef<HTMLDialogElement>(null);
  const [localAbout, setLocalAbout] = useState("");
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

  function exit(clear: boolean, restricted = false) {
    if (clear) {
      setAnswers(emptyAnswers);
      setName("");
    }
    setScreen(restricted ? "restricted" : "home");
    if (!restricted) requestAnimationFrame(() => field.current?.focus());
  }

  const soundButton = (
    <button className="circle" type="button" onClick={toggleSound} aria-label="Sound effects"
      aria-pressed={sound} title={sound ? "Mute sounds" : "Enable sounds"}>
      {sound ? <AudioLines /> : <VolumeX />}
    </button>
  );

  if (screen === "questionnaire") {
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
      {screen === "restricted" && <AgeGate restricted onBack={() => exit(true)} />}
      <header className="topbar bounds">
        <Wordmark />
        <nav aria-label="Main">
          <a href="#how">How it works</a>
          <button type="button" onClick={() => {
            setLocalAbout(isLoopback() ? location.hostname : "");
            about.current?.showModal();
          }}>About</button>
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
          setScreen("questionnaire");
        }}>
          <label htmlFor="person">Expose a Cheater</label>
          <div className="search">
            <Search aria-hidden="true" />
            <input ref={field} id="person" autoComplete="off" enterKeyHint="go"
              placeholder="Enter their first name..." maxLength={60} required
              pattern={"(?=.*\\S)[^\\p{Cc}\\p{Zl}\\p{Zp}]*"} title="Enter a first name"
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
        <p>You must be 18 or older to select photos. Everyone shown must be at least 18.</p>
        <p>{localAbout ? <><strong>Local review</strong><br /><span>{localNotice}</span></>
          : "Photo analysis is unavailable. Selected files stay in this browser."}</p>
        {localAbout === "127.0.0.1" && (
          <p>In the private version, choosing Generate sends the originals to your local server. OpenAI receives
            full images, questionnaire answers, framing and brightness for a token count and a report.
            For groups and manual selections, it also receives the selected position.</p>
        )}
        <p>Review the share card before exporting. The name is included by default. Adding a photo is optional.</p>
        <p>Starting over clears your answers from this tab.</p>
      </dialog>
    </main>
  );
}
