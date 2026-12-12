import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, Heart, HeartCrack, LockKeyhole,
  Mars, MessageCircle, Orbit, Gem, UserRound, UsersRound, Venus, X,
} from "lucide-react";
import { StepArt, Wordmark } from "./artwork";
import PhotoStep, { type PhotoResult } from "./PhotoStep";
import Wrapped from "./Wrapped";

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
  photo?: PhotoResult;
};

export const emptyAnswers: Answers = {
  age: "", gender: "", relationship: "",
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
  const [seed] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0]);
  const heading = useRef<HTMLHeadingElement>(null);
  const { age, gender, relationship, photo } = answers;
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
  }, [step, responding]);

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
    null,
    <><em>{self ? "Your" : possessive}</em> Wrapped profile</>,
  ];

  const summary = [
    ["Age", Number(age)],
    ["Gender", gender + " · " + pronouns],
    ["Relationship", self ? "You" : relationship],
    ["Photo edition", photo?.label ?? "Skipped"],
  ] as const;

  if (step === 6) return (
    <Wrapped name={name} seed={seed} photoCards={photo?.cards ?? []}
      onBack={() => move(5)} onExit={() => onExit(true)} soundButton={soundButton} onSound={onSound} />
  );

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
      ) : step === 4 ? (
        <PhotoStep previous={photo} onSound={onSound}
          onBack={() => {
            move(editing ? 5 : 3);
            setEditing(undefined);
          }}
          onDone={result => {
            setAnswers({ ...answers, photo: result });
            move(5);
            setEditing(undefined);
          }} />
      ) : (
        <section key={step} className="question bounds">
          <StepArt step={step} />
          <form className="panel" onSubmit={(event) => {
            event.preventDefault();
            if (step === 5) return;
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
            {step === 5 && (
              <>
                <p className="hint">Next, write a fictional date in three scenes. Only your scene choices and a random bonus shape the story score.</p>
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
                <button className="pill next" type="button" onClick={() => move(6)}>Start the story <ArrowRight size={20} /></button>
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
