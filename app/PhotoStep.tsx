import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ScanLine } from "lucide-react";
import { rejection, type PhotoEdition } from "../lib/photo/edition";
import { StepArt } from "./artwork";
import { PhotoPicker } from "./portrait";
import styles from "./PhotoStep.module.css";

export type PhotoResult = Pick<PhotoEdition, "cards"> & { label: string };

type Props = {
  onBack: () => void;
  onDone: (photo: PhotoResult) => void;
  onSound?: (frequency: number) => void;
};
type Mode = { vision: boolean };
type Stage = "select" | "validating" | "analyzing" | "complete" | "rejected" | "unavailable";
const progress = {
  validating: "Validating the selection…",
  analyzing: "Looking for visible details…",
};

async function analyze(file: File, signal: AbortSignal, analyzing: () => void) {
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
        else if (event.state === "complete" && event.edition?.cards?.length) return event.edition as PhotoEdition;
        else throw new Error();
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export default function PhotoStep({ onBack, onDone, onSound }: Props) {
  const [mode, setMode] = useState<Mode>();
  const [availabilityCheck, setAvailabilityCheck] = useState(0);
  const [stage, setStage] = useState<Stage>("select");
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<PhotoEdition[]>([]);
  const run = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const selecting = stage === "select";
  const failed = stage === "rejected" || stage === "unavailable";
  const complete = stage === "complete";
  const busy = !selecting && !failed && !complete;

  useEffect(() => {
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
  }, [selecting, failed, complete]);

  function reset() {
    run.current?.abort();
    run.current = null;
    setFiles([]);
    setResults([]);
    setConsent(false);
    setStage("select");
  }

  async function start() {
    if (!mode?.vision || checking || run.current || !consent || !files.length) return;
    const controller = new AbortController();
    run.current = controller;
    onSound?.(540);
    setFiles([]);
    const editions = [];
    try {
      for (const file of files) {
        if (!file.size || file.size > 8 * 1024 * 1024) {
          setStage("rejected");
          return;
        }
        setStage("validating");
        const edition = await analyze(file, AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
          () => { if (!controller.signal.aborted) setStage("analyzing"); });
        if (controller.signal.aborted) return;
        if (!edition) return setStage("rejected");
        editions.push(edition);
      }
      setResults(editions);
      setStage("complete");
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
          {selecting ? <>Upload <em>image</em></> : failed ? <>Try another <em>shot.</em></> :
            complete ? <>In the <em>frame.</em></> : <>One <em>moment.</em></>}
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
                I have permission to share these photos and agree to send them to Google Gemini for analysis.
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
          <p role="alert">{stage === "rejected" ? rejection :
            "Photo analysis is unavailable. Please try again in a moment."}</p>
          <button type="button" className="pill next" onClick={reset}>Choose photos</button>
        </>}
        {complete && <>
          <p className="hint">These details only shape the photo cards. The dating assessment follows separately.</p>
          {results.map((result, i) => (
            <div className={styles.findings} key={i}>
              <p>{results.length > 1 && `Photo ${i + 1} · `}Visual observations</p>
              <h2>{result.cards[0].title}</h2>
              <span>{result.observations.join(" · ") || result.cards[0].detail}</span>
            </div>
          ))}
          <button type="button" className="pill next" onClick={() => onDone({
            label: results.length === 1 ? "1 photo" : results.length + " photos",
            cards: results.flatMap(result => result.cards),
          })}>Continue <ArrowRight size={20} /></button>
        </>}
        <div className={styles.footer}>
          <button type="button" onClick={selecting || failed ? onBack : reset}>
            <ArrowLeft size={18} /> {busy ? "Cancel" : complete ? "Change image" : "Back"}
          </button>
          <a href="https://github.com/paddybanerjee09/theredflag/issues/new?title=Photo%20edition%20feedback&amp;body=Describe%20the%20problem%20without%20including%20images%20or%20personal%20details."
            target="_blank" rel="noopener noreferrer">Report a problem</a>
        </div>
      </form>
    </section>
  );
}
