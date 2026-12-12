import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ScanLine } from "lucide-react";
import { isPhotoEdition, rejection } from "../lib/photo/edition";
import type { PhotoReceipt, QuizSummary, ReportInput } from "../lib/photo/context";
import { analyzeFrames } from "../lib/vision/client";
import { makeStory, type Story } from "./story";
import { demo } from "./demo";
import { StepArt } from "./artwork";
import { PhotoPicker } from "./portrait";
import styles from "./PhotoStep.module.css";

type Props = {
  quiz: QuizSummary;
  initialFiles?: File[];
  onBack: () => void;
  onDone: (report: { story: Story; files: File[]; quiz: QuizSummary }) => void;
  onSound?: (frequency: number) => void;
};
type Mode = { vision: boolean };
type Stage = "select" | "framing" | "validating" | "analyzing" | "reporting" | "rejected" | "unavailable" | "localFailure";
const progress = {
  framing: "Checking framing on this device…",
  validating: "Validating the selection…",
  analyzing: "Looking for visible details…",
  reporting: "Preparing Wrapped…",
};

async function analyze(file: File, signal: AbortSignal, analyzing: () => void): Promise<PhotoReceipt | null> {
  const response = await fetch("/api/photo", {
    method: "POST", signal, cache: "no-store",
    headers: {
      "X-Photo-Request": "1",
      "Content-Type": file.type,
      "X-Photo-Consent": "permission,gemini",
    },
    body: file,
  });
  if (response.status === 422) return null;
  if (!response.ok || !response.body) throw new Error();
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) throw new Error();
      const lines = (pending + chunk.value).split("\n");
      pending = lines.pop()!;
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.state === "analyzing") analyzing();
        else if (event.state === "complete" && isPhotoEdition(event.edition) && typeof event.proof === "string") {
          return { observations: event.edition.observations, proof: event.proof };
        }
        else throw new Error();
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function requestStory(input: ReportInput, signal: AbortSignal) {
  const response = await fetch("/api/photo", {
    method: "POST", cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(45_000)]),
    headers: {
      "X-Photo-Request": "wrapped",
      "Content-Type": "application/json",
      "X-Photo-Consent": "permission,gemini,quiz",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error();
  const { picks } = await response.json();
  return makeStory(picks, input.quiz.gender, input.quiz.attraction);
}

export default function PhotoStep({ quiz, initialFiles, onBack, onDone, onSound }: Props) {
  const [mode, setMode] = useState<Mode | undefined>(demo.enabled ? { vision: true } : undefined);
  const [availabilityCheck, setAvailabilityCheck] = useState(0);
  const [stage, setStage] = useState<Stage>("select");
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<File[]>(initialFiles ?? []);
  const [checking, setChecking] = useState(false);
  const run = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const selecting = stage === "select";
  const failed = stage === "rejected" || stage === "unavailable" || stage === "localFailure";
  const busy = !selecting && !failed;

  useEffect(() => {
    if (demo.enabled) return;
    const controller = new AbortController();
    fetch("/api/photo", { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(value => { if (!controller.signal.aborted) setMode(value); })
      .catch(() => { if (!controller.signal.aborted) setMode({ vision: false }); });
    return () => {
      controller.abort();
      run.current?.abort();
    };
  }, [availabilityCheck]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [selecting, failed]);

  function reset() {
    run.current?.abort();
    run.current = null;
    setFiles([]);
    setConsent(false);
    setStage("select");
  }

  async function start() {
    if (!mode?.vision || checking || run.current || !consent || !files.length) return;
    const controller = new AbortController();
    run.current = controller;
    onSound?.(540);
    setFiles([]);
    setStage("framing");
    if (demo.enabled) {
      // Demo branch: play the progress states, then open the fixed story. No requests.
      const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
      for (const stage of ["framing", "validating", "analyzing", "reporting"] as const) {
        setStage(stage);
        await wait(900);
        if (controller.signal.aborted) return;
      }
      onDone({ story: demo.story, files, quiz });
      return;
    }
    const frames = await analyzeFrames(files, controller.signal).catch(() => null);
    if (controller.signal.aborted) return;
    if (!frames) return setStage("localFailure");
    const photos: ReportInput["photos"] = [];
    try {
      for (const [index, file] of files.entries()) {
        if (!file.size || file.size > 8 * 1024 * 1024) {
          setStage("rejected");
          return;
        }
        setStage("validating");
        const receipt = await analyze(file, AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
          () => { if (!controller.signal.aborted) setStage("analyzing"); });
        if (controller.signal.aborted) return;
        if (!receipt) return setStage("rejected");
        photos.push({ frame: frames[index], receipt });
      }
      setStage("reporting");
      const story = await requestStory({ photos, quiz }, controller.signal);
      if (!controller.signal.aborted) onDone({ story, files, quiz });
    } catch {
      if (!controller.signal.aborted) setStage("unavailable");
    }
  }

  return (
    <section className={`question bounds ${styles.step}`} data-state={stage}>
      <StepArt step={6} />
      <form className="panel" onSubmit={event => {
        event.preventDefault();
        if (selecting) void start();
      }}>
        <p className={styles.eyebrow}><ScanLine size={19} /> Photo edition · Required</p>
        <h1 tabIndex={-1} ref={heading}>
          {selecting ? <>Upload <em>image</em></> : failed ? <>Try another <em>shot.</em></> : <>One <em>moment.</em></>}
        </h1>
        {selecting && <>
          <PhotoPicker files={files} checking={checking} setChecking={setChecking} onChange={next => {
            setConsent(false);
            setFiles(next);
          }} />
          {files.length > 0 && mode?.vision ? (
            <>
              <label className={styles.consent}>
                <input type="checkbox" required checked={consent}
                  onChange={event => setConsent(event.target.checked)} />
                I have permission to send these photos, framing, brightness, face and pose counts, age range,
                zodiac sign, gender, attraction and relationship to Google Gemini for analysis.
              </label>
              <button className="pill next" type="submit" disabled={checking || !consent}>
                Analyze photos <ArrowRight size={20} />
              </button>
            </>
          ) : (
            <p className={styles.note} role="status">{!mode ? "Checking availability…" : mode.vision
              ? "Google Gemini describes visible details after submission."
              : "Photo analysis is unavailable. Selected files stay in this browser."}</p>
          )}
          {mode && !mode.vision && <button type="button" className="pill next" onClick={() => {
            setMode(undefined);
            setAvailabilityCheck(count => count + 1);
          }}>Check again</button>}
        </>}
        {busy && <p role="status" className="hint">{progress[stage]}</p>}
        {failed && <>
          <p role="alert">{stage === "rejected" ? rejection : stage === "localFailure"
            ? "This device couldn’t process the selection. Try a smaller photo or a browser with WebGL." :
            "Photo analysis is unavailable. Please try again in a moment."}</p>
          <button type="button" className="pill next" onClick={reset}>Choose photos</button>
        </>}
        <div className={styles.footer}>
          <button type="button" onClick={selecting || failed ? onBack : reset}>
            <ArrowLeft size={18} /> {busy ? "Cancel" : "Back"}
          </button>
          <a href="https://github.com/paddybanerjee09/theredflag/issues/new?title=Photo%20edition%20feedback&amp;body=Describe%20the%20problem%20without%20including%20images%20or%20personal%20details."
            target="_blank" rel="noopener noreferrer">Report a problem</a>
        </div>
      </form>
    </section>
  );
}
