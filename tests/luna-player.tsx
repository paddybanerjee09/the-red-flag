import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, AudioLines, VolumeX } from "lucide-react";
import { Wordmark } from "../app/artwork";
import Wrapped from "../app/wrapped";
import type { PhotoSelection } from "../lib/photo/context";
import { rememberFocus } from "../app/portraitFocus";
import type { Story } from "../app/story";

type Example = {
  title: string;
  edition: number;
  author: "Luna" | "Test fixture";
  photos: string[];
  selections?: PhotoSelection[];
  story: Story;
};
type Playback = {
  examples: Example[];
  profile: { name: string; age: string; gender: string; relationship: string; into: string };
};

const { profile, examples }: Playback = JSON.parse(document.getElementById("plays")!.textContent!);

function fileOf(dataUrl: string, photo: number) {
  const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), c => c.charCodeAt(0));
  return new File([bytes], "photo-" + (photo + 1) + ".png", { type: "image/png" });
}

function PlayerReview() {
  const [current, setCurrent] = useState<{ entry: Example; photos: File[] }>();
  const [sound, setSound] = useState(true);
  const last = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);

  function playTone(frequency: number) {
    if (typeof AudioContext === "undefined") return;
    const context = audio.current ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.08, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.1);
  }

  useLayoutEffect(() => {
    if (!current && last.current !== null) document.getElementById("play-" + last.current)?.focus();
  }, [current]);

  const soundButton = (
    <button type="button" className="circle" aria-label="Sound effects" aria-pressed={sound}
      onClick={() => { if (!sound) playTone(440); setSound(!sound); }}>
      {sound ? <AudioLines /> : <VolumeX />}
    </button>
  );

  const close = () => setCurrent(undefined);
  if (current) return (
    <Wrapped name={profile.name} profile={{ ...profile, photos: current.photos }} story={current.entry.story}
      self={profile.relationship === "Self"} onClose={close} onRestart={close} soundButton={soundButton} onSound={sound ? playTone : undefined} />
  );

  return (
    <main className="screening bounds">
      <header className="topbar"><Wordmark /><div className="tools"><small>Offline review</small>{soundButton}</div></header>
      <h1>Cheater <em>Wrapped.</em></h1>
      <p>Choose a set to play Wrapped and save a poster.</p>
      <div className="collection">
        {examples.map((entry, index) => (
          <button type="button" key={index} id={"play-" + index} onClick={() => {
            last.current = index;
            if (sound) playTone(330);
            const photos = entry.photos.map(fileOf);
            entry.selections?.forEach((selection, i) => rememberFocus(photos[i], selection));
            setCurrent({ entry, photos });
          }}>
            <span className="print" data-edition={entry.edition}>
              {/* All previews are local normalized PNGs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" src={entry.photos[entry.edition === 4 ? 3 : 0]} />
              <span>0{entry.edition}</span>
            </span>
            <span className="entry-name">{entry.title}<ArrowUpRight aria-hidden /></span>
            <small>{entry.photos.length === 1 ? "1 photo" : entry.photos.length + " photos"} · {entry.author}</small>
          </button>
        ))}
      </div>
      <p className="test-credit">{examples.some(entry => entry.selections) ? "Private review." : "Synthetic photos and profile."} Saved reports play entirely on this device.</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<PlayerReview />);
