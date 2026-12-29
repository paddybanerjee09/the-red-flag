import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, Heart, HeartCrack, LockKeyhole,
  Mars, MessageCircle, Orbit, Gem, UserRound, UsersRound, Venus, VenusAndMars, X,
} from "lucide-react";
import { StepArt, Wordmark } from "./artwork";
import PhotoStep from "./PhotoStep";
import { ageMessage, parseSubjectAge, relationshipLabel, type QuizSummary } from "../lib/photo/context";
import { disclaimer } from "./disclaimer";
import type { Story } from "./story";
import Wrapped from "./wrapped";
import { AgeGate } from "./AgeGate";

const steps = ["age", "gender", "attraction", "relationship", "photo", "profile", "wrapped"] as const;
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
  { label: "Partner", icon: Heart, reply: "Projecting, much?" },
  { label: "Spouse", icon: Gem, reply: "Refer to the disclaimer" },
  { label: "Ex", icon: HeartCrack, reply: "I think you already know the answer…" },
  { label: "A friend", icon: UsersRound, reply: "Suuuuuure" },
  { label: "Undisclosed", icon: LockKeyhole, reply: "You’re making it my business." },
  { label: "Talking Stage/Situationship", icon: MessageCircle, reply: "The pre-game interview…" },
];

type Answers = {
  age: string;
  uploaderAdult: boolean;
  gender: string;
  attraction: string;
  relationship: string;
  report?: { story?: Story; files: File[]; quiz: QuizSummary };
};

export const emptyAnswers: Answers = {
  age: "", uploaderAdult: false, gender: "", attraction: "", relationship: "",
};

type Props = {
  name: string;
  answers: Answers;
  setAnswers: (answers: Answers) => void;
  onExit: (clear: boolean, restricted?: boolean) => void;
  soundButton: ReactNode;
  onSound?: (frequency: number) => void;
};

export default function Questionnaire({ name, answers, setAnswers, onExit, soundButton, onSound }: Props) {
  const [responding, setResponding] = useState(false);
  const [requestedStep, setStep] = useState<Step>("age");
  const [invalidAge, setInvalidAge] = useState(false);
  const { report, age, gender, attraction, relationship, uploaderAdult } = answers;
  const subjectAge = parseSubjectAge(age);
  const destination = (requestedStep === "profile" && !report) || (requestedStep === "wrapped" && !report?.story)
    ? "photo" : requestedStep;
  const showGate = destination === "photo" && !uploaderAdult && subjectAge !== null;
  // Never mount the picker or request a session behind the dialog.
  const step = subjectAge === null ? "age" : showGate ? "relationship" : destination;
  const index = steps.indexOf(step);
  const [backwards, setBackwards] = useState(false);
  const [editing, setEditing] = useState<Answers>();
  const heading = useRef<HTMLHeadingElement>(null);
  const reopen = useRef<HTMLButtonElement>(null);
  const restorePlayerFocus = useRef(false);
  const self = relationship === "Self";
  const subject = self ? "you" : name;
  const possessive = self ? "your" : name + "’s";
  const reply = relationships.find((item) => item.label === relationship)?.reply;
  const choiceField = step === "gender" || step === "attraction" || step === "relationship" ? step : null;
  const options = step === "relationship" ? relationships : step === "attraction" ? attractions : genders;
  const choice = choiceField && answers[choiceField];
  const quiz: QuizSummary | null = subjectAge === null ? null : { name, age: subjectAge, gender, attraction, relationship };
  const needsUpdate = report && (!report.story || !quiz ||
    (Object.keys(quiz) as (keyof QuizSummary)[]).some(key => quiz[key] !== report.quiz[key]));

  useEffect(() => {
    if (showGate) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (step === "profile" && restorePlayerFocus.current) {
      restorePlayerFocus.current = false;
      reopen.current?.focus();
      return;
    }
    const target = step === "age" ? document.getElementById("age") : heading.current;
    target?.focus({ preventScroll: true });
  }, [step, responding, showGate]);

  function move(next: Step) {
    setInvalidAge(false);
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
    gender: <>What is <em>{possessive}</em> gender?</>,
    attraction: <>Who {self ? "are" : "is"} <em>{subject}</em> into?</>,
    relationship: <>Who is <em>{name}?</em></>,
    profile: <><em>{self ? "Your" : possessive}</em> Wrapped profile</>,
  };

  const summary = [
    ["age", "Age", Number(age)],
    ["gender", "Gender", gender],
    ["attraction", "Attracted to", attraction],
    ["relationship", "Relationship", self ? "You" : relationshipLabel(relationship)],
    ["photo", "Photo edition", !report ? "Required" : report.files.length === 1 ? "1 photo" : `${report.files.length} photos`],
  ] as const;

  if (step === "wrapped") return report?.story && (
    <Wrapped name={name} self={self} story={report.story}
      profile={{ age, gender, into: attraction, relationship, photos: report.files }}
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
      {showGate && (
        <AgeGate restricted={false} onBack={() => move("relationship")}
          onAccept={() => setAnswers({ ...answers, uploaderAdult: true })}
          onDecline={() => onExit(true, true)} />
      )}
      {responding && reply ? (
        <Reaction reply={reply} answer={self ? "I am " + name : relationshipLabel(relationship)} onNext={advance} />
      ) : step === "photo" ? uploaderAdult && quiz && (
        <PhotoStep step={index + 1} uploaderAdult={uploaderAdult} onSound={onSound} quiz={quiz} initialFiles={report?.files}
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
            if (step === "age" && subjectAge === null) {
              setInvalidAge(true);
              return;
            }
            if (editing && report && ((step === "age" && editing.age !== age) ||
                (choiceField && editing[choiceField] !== answers[choiceField]))) {
              // Returning to a previous answer must not revive a retired story.
              setAnswers({ ...answers, report: { files: report.files, quiz: report.quiz } });
            }
            if (step === "relationship" && reply) {
              setResponding(true);
              onSound?.(310);
              return;
            }
            advance();
          }}>
            <h1 ref={heading} id="question" tabIndex={-1}>{questions[step]}</h1>
            {step === "age" && (
              <>
                <label className="age">
                  <input id="age" value={age} ref={input => input?.setCustomValidity(subjectAge === null ? ageMessage : "")}
                    required type="text" inputMode="numeric" enterKeyHint="next"
                    title={ageMessage} aria-labelledby="question" placeholder="Age" autoComplete="off"
                    aria-invalid={invalidAge} aria-describedby={invalidAge ? "age-error" : undefined}
                    onInvalid={event => {
                      event.preventDefault();
                      event.currentTarget.focus();
                      setInvalidAge(true);
                    }}
                    onChange={event => {
                      setInvalidAge(false);
                      setAnswers({ ...answers, age: event.currentTarget.value });
                    }} />
                  years old
                </label>
                {invalidAge && <p role="alert" id="age-error">{ageMessage}</p>}
              </>
            )}
            {choiceField && (
              <div className="options" data-field={choiceField} role="radiogroup" aria-labelledby="question">
                {options.map(({ label, icon: Icon }) => (
                  <label key={label}>
                    <input type="radio" name="answer" value={label} required checked={choice === label}
                      aria-label={label === "Talking Stage/Situationship" ? label : undefined}
                      onChange={() => {
                        setAnswers({ ...answers, [choiceField]: label });
                        onSound?.(460);
                      }} />
                    <Icon aria-hidden="true" size={21} />
                    <span>{label === "Self" ? "I am " + name : label === "Talking Stage/Situationship"
                      ? <>Talking Stage/<br />Situationship</> : relationshipLabel(label)}</span>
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
                disabled={choiceField !== null && !choice}>
                {editing && step !== "relationship" ? "Save" : "Continue"} <ArrowRight size={20} />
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
  const trigger = useRef<HTMLButtonElement>(null);
  const notice = useRef<HTMLDialogElement>(null);
  const [manual, setManual] = useState(false);

  function showDisclaimer() {
    // A reader who opened the notice should decide when to leave this reply.
    setManual(true);
    notice.current?.showModal();
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    next.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (manual || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(onNext, answer === "Spouse" ? 6500 : 3600);
    return () => window.clearTimeout(timer);
  }, [answer, manual, onNext]);

  return (
    <section className="conversation bounds">
      <div className="sent">{answer}</div>
      <div className="sender">The Red Flag</div>
      <div className="typing" aria-hidden="true"><i /><i /><i /></div>
      <h1 className="response" role="status">
        {answer === "Spouse" ? <>Refer to the <button type="button" ref={trigger} className="disclaimer-link"
          aria-haspopup="dialog" onClick={showDisclaimer}
          onPointerMove={event => { if (!manual && event.pointerType === "mouse") showDisclaimer(); }}
          onFocus={event => { if (!manual && event.currentTarget.matches(":focus-visible")) showDisclaimer(); }}
        >disclaimer</button></> : reply}
      </h1>
      {answer === "Spouse" && (
        <dialog ref={notice} aria-label="Disclaimer" aria-describedby="disclaimer-text" className="spouse-notice"
          onClose={() => trigger.current?.focus({ preventScroll: true })}
          onClick={event => {
            if (event.target === event.currentTarget) notice.current?.close();
          }}>
          <div>
            <button type="button" className="circle close" aria-label="Close disclaimer" onClick={() => notice.current?.close()}><X /></button>
            <h2>Disclaimer</h2>
            <p id="disclaimer-text">{disclaimer}</p>
          </div>
        </dialog>
      )}
      <button type="button" ref={next} className="back" onClick={onNext}>
        Next <ArrowRight size={20} />
      </button>
    </section>
  );
}
