import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, Heart, HeartCrack, LockKeyhole,
  Mars, MessageCircle, Orbit, Gem, UserRound, UsersRound, Venus, VenusAndMars, X,
} from "lucide-react";
import { StepArt, Wordmark } from "./artwork";
import PhotoStep from "./PhotoStep";
import { ageGroup, type QuizSummary } from "../lib/photo/context";
import type { Story } from "./story";
import Wrapped from "./wrapped";
import { BirthdayFields, ZodiacReveal } from "./Zodiac";
import { months, zodiacSign } from "../lib/zodiac";

const steps = ["age", "birthday", "gender", "attraction", "relationship", "photo", "profile", "wrapped"] as const;
type Step = typeof steps[number];
const questionCount = steps.indexOf("profile");

const attractions = [
  { label: "Male", icon: Mars },
  { label: "Female", icon: Venus },
  { label: "Both", icon: VenusAndMars },
  { label: "Other", icon: Orbit },
];
const genders = attractions.filter(option => option.label !== "Both");

const relationships = [
  { label: "Self", icon: UserRound, reply: "Self awareness is the first step...." },
  { label: "Partner", icon: Heart, reply: "Trust is under review." },
  { label: "Spouse", icon: Gem, reply: "😬" },
  { label: "Ex", icon: HeartCrack, reply: "Prior evidence noted." },
  { label: "Talking Stage/Situationship", icon: MessageCircle, reply: "" },
  { label: "Undisclosed", icon: LockKeyhole, reply: "Apologies" },
  { label: "A friend", icon: UsersRound, reply: "Yeah right" },
];

type Answers = {
  age: string;
  month: number;
  day: number;
  gender: string;
  attraction: string;
  relationship: string;
  report?: { story: Story; files: File[]; quiz: QuizSummary };
};

export const emptyAnswers: Answers = {
  age: "", month: 0, day: 0, gender: "", attraction: "", relationship: "",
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
  const [requestedStep, setStep] = useState<Step>("age");
  const { report } = answers;
  const step = !report && (requestedStep === "profile" || requestedStep === "wrapped") ? "photo" : requestedStep;
  const index = steps.indexOf(step);
  const [backwards, setBackwards] = useState(false);
  const [editing, setEditing] = useState<Answers>();
  const heading = useRef<HTMLHeadingElement>(null);
  const reopen = useRef<HTMLButtonElement>(null);
  const restorePlayerFocus = useRef(false);
  const { age, month, day, gender, attraction, relationship } = answers;
  const self = relationship === "Self";
  const subject = self ? "you" : name;
  const possessive = self ? "your" : name + "’s";
  const reply = relationships.find((item) => item.label === relationship)?.reply;
  const choiceField = step === "gender" || step === "attraction" || step === "relationship" ? step : null;
  const options = step === "relationship" ? relationships : step === "attraction" ? attractions : genders;
  const choice = choiceField && answers[choiceField];
  const sign = zodiacSign(month, day);
  const quiz = { ageGroup: ageGroup(Number(age)), sign, gender, attraction, relationship };
  const needsUpdate = report && (Object.keys(quiz) as (keyof QuizSummary)[]).some(key => quiz[key] !== report.quiz[key]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (step === "profile" && restorePlayerFocus.current) {
      restorePlayerFocus.current = false;
      reopen.current?.focus();
      return;
    }
    const target = step === "age" ? document.getElementById("age") : heading.current;
    target?.focus({ preventScroll: true });
  }, [step, responding]);

  function move(next: Step) {
    const destination = steps.indexOf(next);
    setBackwards(destination < index);
    setStep(next);
    onSound?.(destination < index ? 220 : 380 + destination * 50);
  }

  function advance() {
    setResponding(false);
    move(editing ? "profile" : steps[index + 1]);
    setEditing(undefined);
  }

  const questions = {
    age: self ? <>How old are <em>you?</em></> : <>How old is <em>{name}?</em></>,
    birthday: <>When is <em>{possessive}</em> birthday?</>,
    gender: <>What is <em>{possessive}</em> gender?</>,
    attraction: <>Who {self ? "are" : "is"} <em>{subject}</em> into?</>,
    relationship: <>Who is <em>{name}?</em></>,
    profile: <><em>{self ? "Your" : possessive}</em> Wrapped profile</>,
  };

  const summary = [
    ["age", "Age", Number(age)],
    ["birthday", "Birthday", sign && months[month - 1].name + " " + day + " · " + sign],
    ["gender", "Gender", gender],
    ["attraction", "Attracted to", attraction],
    ["relationship", "Relationship", self ? "You" : relationship],
    ["photo", "Photo edition", !report ? "Required" : report.files.length === 1 ? "1 photo" : `${report.files.length} photos`],
  ] as const;

  if (step === "wrapped") return report && (
    <Wrapped name={name} self={self} story={report.story}
      profile={{ age, birthday: `${months[month - 1].name} ${day} · ${sign}`, gender, into: attraction, relationship, photos: report.files }}
      onClose={() => { restorePlayerFocus.current = true; move("profile"); }}
      onRestart={() => onExit(true)} soundButton={soundButton} onSound={onSound} />
  );

  return (
    <main className="onboarding" data-step={index + 1} data-back={backwards}>
      <header className="topbar bounds">
        <Wordmark />
        {index < questionCount && !responding && (
          <div className="progress">
            <span>Question {index + 1} of {questionCount}</span>
            <div>{steps.slice(0, questionCount).map((key, i) => <i key={key} data-filled={i <= index} />)}</div>
          </div>
        )}
        <div className="tools">
          {soundButton}
          <button type="button" className="circle" aria-label="Exit and clear answers" title="Exit and clear answers" onClick={() => onExit(true)}><X /></button>
        </div>
      </header>
      {responding && step === "birthday" ? (
        <ZodiacReveal month={month} day={day} subject={self ? "You" : name} onNext={advance} />
      ) : responding && reply ? (
        <Reaction reply={reply} answer={self ? "I am " + name : relationship} onNext={advance} />
      ) : step === "photo" ? (
        <PhotoStep onSound={onSound} quiz={quiz} initialFiles={report?.files}
          onBack={() => {
            move(editing ? "profile" : "relationship");
            setEditing(undefined);
          }}
          onDone={report => {
            setAnswers({ ...answers, report });
            setEditing(undefined);
            move("wrapped");
          }} />
      ) : (
        <section key={step} className="question bounds">
          <StepArt step={index + 1} />
          <form className="panel" onSubmit={(event) => {
            event.preventDefault();
            if (step === "profile") return;
            if (step === "birthday" || (step === "relationship" && reply)) {
              setResponding(true);
              onSound?.(310);
              return;
            }
            advance();
          }}>
            <h1 ref={heading} id="question" tabIndex={-1}>{questions[step]}</h1>
            {step === "age" && (
              <label className="age">
                <input id="age" value={age} required type="text" inputMode="numeric" enterKeyHint="next"
                  pattern="0*[1-9][0-9]*" title="Enter an age in whole years above zero"
                  maxLength={3} aria-labelledby="question" placeholder="Age" autoComplete="off"
                  onChange={(event) => setAnswers({ ...answers, age: event.target.value })} />
                years old
              </label>
            )}
            {step === "birthday" && (
              <BirthdayFields month={month} day={day}
                onChange={(month, day) => setAnswers({ ...answers, month, day })} />
            )}
            {choiceField && (
              <div className="options" data-field={choiceField} role="radiogroup" aria-labelledby="question">
                {options.map(({ label, icon: Icon }) => (
                  <label key={label}>
                    <input type="radio" name="answer" value={label} required checked={choice === label}
                      onChange={() => {
                        setAnswers({ ...answers, [choiceField]: label });
                        onSound?.(460);
                      }} />
                    <Icon aria-hidden="true" size={21} />
                    <span>{label === "Self" ? "I am " + name : label}</span>
                    {choice === label && <Check className="check" aria-hidden="true" size={20} />}
                  </label>
                ))}
              </div>
            )}
            {step === "profile" && (
              <>
                <p className="hint">Select a detail to edit it.</p>
                <div className="summary">
                  {summary.map(([field, label, value]) => (
                    <button type="button" key={label} onClick={() => {
                      setEditing(answers);
                      move(field);
                    }}>
                      <span>{label}</span><strong>{value}</strong><ChevronRight size={20} />
                    </button>
                  ))}
                </div>
                <button ref={reopen} className="pill next" type="button" disabled={!report}
                  onClick={() => {
                    if (needsUpdate) {
                      setEditing(answers);
                      move("photo");
                    } else move("wrapped");
                  }}>{needsUpdate ? "Update Wrapped" : "View Wrapped"} <ArrowRight size={20} /></button>
                <button className="back" type="button" onClick={() => onExit(true)}>Start over</button>
              </>
            )}
            {step !== "profile" && (
              <button type="submit" className="pill next"
                disabled={choiceField ? !choice : step === "age" ? !age : !sign}>
                {editing && step !== "relationship" && step !== "birthday" ? "Save" : "Continue"} <ArrowRight size={20} />
              </button>
            )}
            {step !== "profile" && (
              <button className="back" type="button" onClick={() => {
                if (editing) {
                  setAnswers(editing);
                  move("profile");
                } else if (index === 0) onExit(false);
                else move(steps[index - 1]);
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
