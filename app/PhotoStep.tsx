import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, ScanLine } from "lucide-react";
import { demos, rejection, type DemoId, type PhotoEdition } from "../lib/photo/edition";
import { StepArt } from "./artwork";
import { PhotoPicker } from "./portrait";
import styles from "./PhotoStep.module.css";

export type PhotoResult = Pick<PhotoEdition, "cards"> & { label: string; demo?: DemoId };

type Props = {
  previous?: PhotoResult;
  onBack: () => void;
  onDone: (photo?: PhotoResult) => void;
  onSound?: (frequency: number) => void;
};
type Mode = { uploads: boolean; vision: boolean };
type Stage = "select" | "validating" | "checking_safety" | "analyzing" | "complete" | "rejected" | "unavailable";
const progress = {
  validating: "Validating the selection…",
  checking_safety: "Checking image safety…",
  analyzing: "Looking for visible details…",
};

async function analyze(source: DemoId | File, signal: AbortSignal, analyzing: () => void) {
  const demo = typeof source === "string";
  const response = await fetch("/api/photo", {
    method: "POST", signal, cache: "no-store",
    headers: {
      "X-Photo-Request": "1",
      "Content-Type": demo ? "application/json" : source.type,
      ...(!demo && { "X-Photo-Consent": "adults,permission,external-ai" }),
    },
    body: demo ? JSON.stringify({ demo: source }) : source,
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
        else if (event.state === "complete") return event.edition as PhotoEdition;
        else throw new Error();
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export default function PhotoStep({ previous, onBack, onDone, onSound }: Props) {
  const [mode, setMode] = useState<Mode>();
  const [stage, setStage] = useState<Stage>("select");
  const [demo, setDemo] = useState<DemoId | undefined>(previous?.demo);
  const [personal, setPersonal] = useState(false);
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<PhotoEdition[]>([]);
  const run = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const selecting = stage === "select";
  const selected = demos.find(item => item.id === demo);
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
      .catch(() => { if (!controller.signal.aborted) setStage("unavailable"); });
    return () => {
      controller.abort();
      run.current?.abort();
    };
  }, []);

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
    setPersonal(false);
    setDemo(undefined);
    setStage("select");
  }

  async function start() {
    if (!mode || run.current || (personal ? !mode.uploads || !consent || !files.length : !demo)) return;
    const controller = new AbortController();
    run.current = controller;
    setStage("validating");
    onSound?.(540);
    const sources = personal ? files : [demo!];
    setFiles([]);
    const editions = [];
    try {
      for (const source of sources) {
        if (source instanceof File && (!source.size || source.size > 8 * 1024 * 1024)) {
          setStage("rejected");
          return;
        }
        setStage("checking_safety");
        const edition = await analyze(source, AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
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

  const preview = !selecting && !failed && selected;
  return (
    <section className={`question bounds ${styles.step}`} data-state={stage}>
      {preview ? (
        <div className={`photo-frame ${styles.print}`} key={preview.id}>
          <Image unoptimized width={500} height={500} src={`/assets/demos/${preview.id}.webp`} alt={preview.alt} />
          <span>{preview.label} &nbsp; / &nbsp; Demo</span>
        </div>
      ) : <StepArt step={4} />}
      <form className="panel" onSubmit={event => {
        event.preventDefault();
        if (selecting) void start();
      }}>
        <p className={styles.eyebrow}><ScanLine size={19} /> Photo edition · Optional</p>
        <h1 tabIndex={-1} ref={heading}>
          {selecting ? <>Upload <em>image</em></> : failed ? <>Try another <em>shot.</em></> :
            complete ? <>In the <em>frame.</em></> : <>One <em>moment.</em></>}
        </h1>
        {selecting && <>
          <p className="hint">{mode?.uploads
            ? "Use a non-explicit image you have permission to submit. Approved images may be processed by an external AI service."
            : "Personal uploads are off. Pick a demo for a photo card or go straight to the fictional story."}</p>
          <div className={styles.demos} role="group" aria-label="Choose a demo image">
            {demos.map(item => (
              <button type="button" key={item.id} aria-pressed={item.id === demo} onClick={() => {
                setDemo(item.id);
                setFiles([]);
                setConsent(false);
                setPersonal(false);
                onSound?.(460);
              }}>
                <Image unoptimized src={`/assets/demos/${item.id}.webp`} width={280} height={280} alt={item.alt} />
                <span>{item.label}{item.id === demo && <Check size={18} />}</span>
              </button>
            ))}
          </div>
          {mode?.uploads && <button type="button" className={styles.link} onClick={() => {
            setDemo(undefined);
            setPersonal(true);
          }}>Choose my own photos</button>}
          {personal ? <>
            <label className={styles.consent}>
              <input type="checkbox" checked={consent} onChange={event => {
                setConsent(event.target.checked);
                setFiles([]);
              }} />
              I’m an adult, everyone pictured is an adult and has given permission, and I agree to external AI processing.
            </label>
            {consent && <PhotoPicker files={files} onChange={setFiles} />}
          </> : <>
            <p className={styles.note}>{!mode ? "Checking availability…" : mode.vision
              ? "The selected demo will go to OpenAI for visual details. Your answers stay here."
              : "These demos use reviewed descriptions. No image goes to an external service."}</p>
            <button className="pill next" type="submit" disabled={!demo || !mode}>
              {mode?.vision ? "Analyze demo" : "See photo details"} <ArrowRight size={20} />
            </button>
          </>}
        </>}
        {busy && <p role="status" className="hint">{progress[stage]}</p>}
        {failed && <>
          <p role="alert">{stage === "rejected" ? rejection :
            "Photo analysis is unavailable. You can still play the fictional story."}</p>
          {mode && <button type="button" className="pill next" onClick={reset}>Choose another image</button>}
        </>}
        {complete && <>
          <p className="hint">These details only shape the photo cards. Your character’s story is separate.</p>
          {results.map((result, i) => (
            <div className={styles.findings} key={i}>
              <p>{results.length > 1 && `Photo ${i + 1} · `}{result.source === "vision" ? "Visual observations" : "Reviewed demo"}</p>
              <h2>{result.cards[0].title}</h2>
              <span>{result.observations.join(" · ") || result.cards[0].detail}</span>
            </div>
          ))}
          <button type="button" className="pill next" onClick={() => onDone({
            label: selected?.label ?? (results.length === 1 ? "1 photo" : results.length + " photos"),
            demo, cards: results.flatMap(result => result.cards),
          })}>Continue <ArrowRight size={20} /></button>
        </>}
        {(selecting || failed) && <button type="button" className="back" onClick={() => onDone()}>Skip photos</button>}
        <div className={styles.footer}>
          <button type="button" onClick={selecting || (!mode && failed) ? onBack : reset}>
            <ArrowLeft size={18} /> {busy ? "Cancel" : complete ? "Change image" : "Back"}
          </button>
          <a href="https://github.com/paddybanerjee09/theredflag/issues/new?title=Photo%20edition%20feedback&amp;body=Describe%20the%20problem%20without%20including%20images%20or%20personal%20details."
            target="_blank" rel="noopener noreferrer">Report a problem</a>
        </div>
      </form>
    </section>
  );
}
