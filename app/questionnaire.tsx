import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, Heart, HeartCrack, LockKeyhole,
  Mars, MessageCircle, Orbit, Gem, Play, UserRound, UsersRound, Venus, X,
} from "lucide-react";
import { StepArt, Wordmark } from "./artwork";
import { PhotoPicker, Portrait } from "./portrait";
import { makeStory, newSeed } from "./story";
import Wrapped from "./wrapped";

const genders = [
  { label: "Male", icon: Mars, pronouns: "he/him" },
  { label: "Female", icon: Venus, pronouns: "she/her" },
  { label: "Other", icon: Orbit, pronouns: "they/them" },
];

const relationships = [
  { label: "Self", icon: UserRound, reply: "Self awareness is the first step...." },
  { label: "Partner", icon: Heart, reply: "Not very trusting are you..." },
  { label: "Spouse", icon: Gem, reply: "😬" },
  { label: "Ex", icon: HeartCrack, reply: "Something tells me you don't need us..." },
  { label: "Talking Stage/Situationship", icon: MessageCircle, reply: "" },
  { label: "None of your business", icon: LockKeyhole, reply: "Apologies" },
  { label: "A friend", icon: UsersRound, reply: "Yeah right" },
];

type Answers = {
  age: string;
  gender: string;
  relationship: string;
  photos: File[];
};

export const emptyAnswers: Answers = {
  age: "", gender: "", relationship: "", photos: [],
};

type Props = {
  name: string;
  answers: Answers;
  setAnswers: (answers: Answers) => void;
  onExit: (clear: boolean) => void;
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
};

export default function Questionnaire({ name, answers, setAnswers, onExit, soundButton, onSound }: Props) {
  const [responding, setResponding] = useState(false);
  const [step, setStep] = useState(1);
  const [backwards, setBackwards] = useState(false);
  const [editing, setEditing] = useState<Answers>();
  const [playing, setPlaying] = useState(false);
  // One seed per run, so replaying or editing the profile keeps the same story.
  const [seed] = useState(newSeed);
  const heading = useRef<HTMLHeadingElement>(null);
  const { age, gender, relationship, photos } = answers;
  const self = relationship === "Self";
  const subject = self ? "you" : name;
  const possessive = self ? "your" : name + "’s";
  const reply = relationships.find((item) => item.label === relationship)?.reply;
  const pronouns = self ? "you" : genders.find((item) => item.label === gender)?.pronouns;
  const options = step === 2 ? genders : relationships;
  const choice = step === 2 ? gender : relationship;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const target = step === 1 ? document.getElementById("age") : heading.current;
    target?.focus({ preventScroll: true });
  }, [step, responding, playing]);

  function move(next: number) {
    if (next === 0) {
      onExit(false);
      return;
    }
    setBackwards(next < step);
    setStep(next);
    onSound?.(next < step ? 220 : 330 + next * 50);
  }

  const questions = [
    <>How old {self ? "are" : "is"} <em>{subject}?</em></>,
    <>What is <em>{possessive}</em> gender?</>,
    <>What is your relationship with <em>{name}?</em></>,
    <>Upload <em>photos</em></>,
    <><em>{self ? "Your" : possessive}</em> Wrapped profile</>,
  ];

  const summary = [
    ["Age", Number(age)],
    ["Gender", gender + " · " + pronouns],
    ["Relationship", self ? "You" : relationship],
    ["Photos", <span className="thumbnails" key="photos">{photos.map((file, index) => <Portrait key={index} file={file} />)}</span>],
  ] as const;

  const story = useMemo(() => makeStory(seed, gender), [seed, gender]);

  if (playing) {
    return (
      <Wrapped story={story} name={name} self={self}
        profile={{ age, gender: gender + " · " + pronouns, relationship, photos }}
        soundButton={soundButton} onSound={onSound}
        onClose={() => setPlaying(false)} onRestart={() => onExit(true)} />
    );
  }

  return (
    <main className="onboarding" data-step={step} data-back={backwards}>
      <header className="topbar bounds">
        <Wordmark />
        {step <= 4 && !responding && (
          <div className="progress">
            <span>Question {step} of 4</span>
            <div>{[1, 2, 3, 4].map((index) => <i key={index} data-filled={index <= step} />)}</div>
          </div>
        )}
        <div className="tools">
          {soundButton}
          <button type="button" className="circle" aria-label="Exit and clear answers" title="Exit and clear answers" onClick={() => onExit(true)}><X /></button>
        </div>
      </header>
      {responding && reply ? (
        <Reaction reply={reply} answer={self ? "I am " + name : relationship}
          onNext={() => {
            setResponding(false);
            move(editing ? 5 : 4);
            setEditing(undefined);
          }} />
      ) : (
        <section key={step} className="question bounds">
          <StepArt step={step} />
          <form className="panel" onSubmit={(event) => {
            event.preventDefault();
            if (step === 5 || (step === 4 && !photos.length)) return;
            if (step === 3 && reply) {
              setResponding(true);
              onSound?.(310);
              return;
            }
            move(editing ? 5 : step + 1);
            setEditing(undefined);
          }}>
            <h1 ref={heading} id="question" tabIndex={-1}>{questions[step - 1]}</h1>
            {step === 1 && (
              <label className="age">
                <input id="age" value={age} required type="text" inputMode="numeric" enterKeyHint="next"
                  pattern="0*[1-9][0-9]*" title="Enter an age in whole years above zero"
                  maxLength={3} aria-labelledby="question" placeholder="Age" autoComplete="off"
                  onChange={(event) => setAnswers({ ...answers, age: event.target.value })} />
                years old
              </label>
            )}
            {(step === 2 || step === 3) && (
              <div className="options" role="radiogroup" aria-labelledby="question">
                {options.map(({ label, icon: Icon }) => (
                  <label key={label}>
                    <input type="radio" name="answer" value={label} required checked={choice === label}
                      onChange={() => {
                        setAnswers({ ...answers, [step === 2 ? "gender" : "relationship"]: label });
                        onSound?.(460);
                      }} />
                    <Icon aria-hidden="true" size={21} />
                    <span>{label === "Self" ? "I am " + name : label}</span>
                    {choice === label && <Check className="check" aria-hidden="true" size={20} />}
                  </label>
                ))}
              </div>
            )}
            {step === 4 && <PhotoPicker files={photos} subject={possessive}
              onChange={(photos) => setAnswers({ ...answers, photos })} />}
            {step === 5 && (
              <>
                <p className="hint">Setup complete. Your answers stay in this tab.</p>
                <div className="summary">
                  {summary.map(([label, value], index) => (
                    <button type="button" key={label} onClick={() => {
                      setEditing(answers);
                      move(index + 1);
                    }}>
                      <span>{label}</span><strong>{value}</strong><ChevronRight size={20} />
                    </button>
                  ))}
                </div>
                <button className="pill next" type="button" onClick={() => {
                  onSound?.(520);
                  setPlaying(true);
                }}>
                  <Play size={20} /> Play {self ? "your" : possessive} Wrapped
                </button>
                <button className="back" type="button" onClick={() => onExit(true)}>Start over</button>
              </>
            )}
            {step < 4 && (
              <button type="submit" className="pill next" disabled={step > 1 && !choice}>
                {editing && step !== 3 ? "Save" : "Continue"} <ArrowRight size={20} />
              </button>
            )}
            {step < 5 && (
              <button className="back" type="button" onClick={() => {
                move(editing ? 5 : step - 1);
                if (editing) setAnswers(editing);
                setEditing(undefined);
              }}>
                <ArrowLeft size={18} /> Back
              </button>
            )}
          </form>
        </section>
      )}
    </main>
  );
}

function Reaction({ answer, reply, onNext }: {
  answer: string;
  reply: string;
  onNext: () => void;
}) {
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    next.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(onNext, 3600);
    return () => window.clearTimeout(timer);
  }, [onNext]);

  return (
    <section className="conversation bounds">
      <div className="sent">{answer}</div>
      <div className="sender">The Red Flag</div>
      <div className="typing" aria-hidden="true"><i /><i /><i /></div>
      <h1 className="response" role="status">{reply}</h1>
      <button type="button" ref={next} className="back" onClick={onNext}>
        Next <ArrowRight size={20} />
      </button>
    </section>
  );
}
