import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { makeBatch } from "../lib/photo/batch";
import { hasFields, isSubjectAge, type PhotoSelection, type Point, type QuizSummary } from "../lib/photo/context";
import { storyFromReply } from "../lib/photo/reply";
import { checkPhoto, PhotoWorkers } from "../lib/vision/client";
import { checkedPhoto, reviewFiles, selectionFor, targetChanged, type ReviewPhoto } from "../lib/vision/review";
import {
  availability, checkEligibility, PermissionRequired, preflight, reportMessage, requestReport,
  SessionExpired, type PhotoMode,
} from "./photoRequests";
import { PersonalReview } from "./PersonalReview";
import { PhotoReview } from "./PhotoReview";
import { ReportWait } from "./ReportWait";
import type { Story } from "./story";
import { PhotoPicker } from "./portrait";
import { rememberFocus } from "./portraitFocus";
import styles from "./PhotoStep.module.css";

type Props = {
  step: number;
  uploaderAdult: true;
  quiz: QuizSummary;
  initialFiles?: File[];
  onBack: () => void;
  onDone: (report: { story: Story; files: File[]; quiz: QuizSummary }) => void;
  onSound?: (frequency: number) => void;
};
export const localNotice = "Local checks run without uploading your photos or answers.";
const personalNotice = "OpenAI receives these images for analysis";
const personalStatus = {
  key: "Generate needs an OpenAI key on the private server. You can still check photos on this device.",
  unavailable: "The private server isn’t ready to generate a report. You can still check photos on this device.",
};
type Stage = "select" | "eligibility" | "framing" | "validating" | "reporting";
const progress = {
  eligibility: "Checking age eligibility…",
  framing: "Checking framing on this device…",
  validating: "Validating the selection…",
  reporting: "Preparing Wrapped…",
};

function PhotoDisclosure() {
  return (
    <div className={styles.disclosure}>
      <div id="photo-notice">
        <p className={styles.previewNotice}>Simulation only. No photos are sent to OpenAI.</p>
        <p>OpenAI would process the photos and answers, including exact age and attraction, for your Cheater Wrapped.</p>
      </div>
      <details>
        <summary>What happens to my information? <ChevronDown aria-hidden="true" size={18} /></summary>
        <p>The Red Flag would check the subject’s age and your adult confirmation. Your browser would check for people and suggest faces for you to select.</p>
        <p>After you continue, OpenAI would receive the full photos, including everyone in the background, the subject’s first name, exact age, gender, who they’re into, your relationship to them and visible photographic details.</p>
        <p>For groups or manual selections, OpenAI would also receive the selected position as percentages from the top left of each photo.</p>
      </details>
    </div>
  );
}

export default function PhotoStep({ step, uploaderAdult, quiz, initialFiles, onBack, onDone, onSound }: Props) {
  const [mode, setMode] = useState<PhotoMode>();
  const [availabilityCheck, setAvailabilityCheck] = useState(0);
  const [stage, setStage] = useState<Stage>("select");
  const [failure, setFailure] = useState("");
  const [oversizedBatch, setOversizedBatch] = useState<string[]>();
  const [expired, setExpired] = useState(false);
  const sessionStart = useRef(0);
  const [consent, setConsent] = useState(false);
  const [photos, setPhotos] = useState<ReviewPhoto[]>(() => reviewFiles(initialFiles ?? []));
  const [checking, setChecking] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [reviewed, setReviewed] = useState<Story>();
  const run = useRef<AbortController | null>(null);
  const admission = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const files = photos.map(photo => photo.file);
  const selecting = stage === "select";
  const personal = typeof mode === "object" ? mode.personal : undefined;
  const onDevice = mode === "local" || !!personal;
  const canCheck = onDevice || mode === "mock";
  const reviewing = photos.some(photo => photo.check);
  const pending = photos.filter(photo => !photo.check);
  // Changing a marker or adding files cannot shrink the rejected batch.
  const batchTooLarge = oversizedBatch?.every(id => photos.some(photo => photo.id === id));
  const missingSubjects = photos.flatMap((photo, index) =>
    photo.check?.status === "ready" && (!photo.problem || photo.problem === "selection") && !selectionFor(photo)
      ? [index + 1] : []);
  const ready = !batchTooLarge && photos.length > 0 && photos.every(photo => selectionFor(photo) !== null);

  useEffect(() => {
    const controller = new AbortController();
    sessionStart.current = Date.now();
    availability(controller.signal)
      .then(value => { if (!controller.signal.aborted) setMode(value); })
      .catch(error => {
        if (controller.signal.aborted) return;
        setFailure(reportMessage(error));
        setMode("preview");
      });
    return () => {
      controller.abort();
      run.current?.abort();
      admission.current = null;
    };
  }, [availabilityCheck]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [selecting]);

  function invalidate() {
    setFailure("");
    setConsent(false);
    admission.current = null;
  }

  function checkAgain() {
    if (run.current || checking) return;
    if (personal) invalidate();
    setFailure("");
    setExpired(false);
    setMode(undefined);
    setAvailabilityCheck(count => count + 1);
  }

  function reset() {
    run.current?.abort();
    run.current = null;
    setWaiting(false);
    setReviewed(undefined);
    invalidate();
    setStage("select");
  }

  function replaceItem(item: ReviewPhoto) {
    setPhotos(current => current.map(photo => photo.id === item.id ? item : photo));
  }

  function selectSubject(photo: ReviewPhoto, selected: number | null, manual?: Point) {
    if (checking || run.current || photo.check?.status !== "ready" ||
        (photo.problem && photo.problem !== "selection")) return;
    if (selected !== null && !photo.check.faces[selected]) return;
    if (manual && !photo.problem && manual.x === photo.manual?.x && manual.y === photo.manual.y) return;
    invalidate();
    replaceItem({ ...photo, selected, manual, problem: undefined });
  }

  async function start(retry?: ReviewPhoto, generating = false) {
    if (!selecting || !canCheck || uploaderAdult !== true || !isSubjectAge(quiz.age) || !consent ||
        checking || run.current || !photos.length) return;
    const targets = retry ? [retry] : pending;
    // Enter or a local retry can check images, but only the dedicated Generate button can send them.
    if (generating && (personal !== "ready" || location.hostname !== "127.0.0.1" || targets.length)) return;
    if (!targets.length && (!ready || (!generating && mode !== "mock"))) return;
    const controller = new AbortController();
    const { signal } = controller;
    run.current = controller;
    setWaiting(!targets.length);
    setFailure("");
    onSound?.(540);
    try {
      if (generating || mode === "mock") {
        if (generating) {
          // Clear all confirmations before sending. A failed or interrupted attempt
          // requires a manual status check and fresh permission, never a replay.
          invalidate();
          setMode({ personal: "unavailable" });
          setStage("eligibility");
          // A long local review can outlast its cookie. Renew it before any POST.
          const refreshed = await availability(signal);
          if (signal.aborted) return;
          if (typeof refreshed !== "object") throw new Error();
          if (refreshed.personal !== "ready") {
            setMode(refreshed);
            setStage("select");
            return;
          }
        } else if (expired) {
          setStage("eligibility");
          sessionStart.current = Date.now();
          const refreshed = await availability(signal);
          if (signal.aborted) return;
          if (refreshed !== "mock") throw new Error();
          setExpired(false);
        } else if (Date.now() - sessionStart.current >= 30 * 60_000) {
          throw new SessionExpired();
        }
        if (!admission.current) {
          setStage("eligibility");
          const token = await checkEligibility(quiz.age, uploaderAdult, signal);
          if (signal.aborted) return;
          admission.current = token;
        }
      }

      if (targets.length) {
        setStage("framing");
        const workers = onDevice ? new PhotoWorkers() : undefined;
        try {
          for (const photo of targets) {
            const result = await checkPhoto(photo.file, photo.id, signal, workers)
              .catch(() => ({ status: "error", reason: "technical" } as const));
            if (signal.aborted) return;
            const next = checkedPhoto(photo, result);
            if (targetChanged(photo, next)) invalidate();
            replaceItem(next);
          }
        } finally {
          workers?.close();
        }
        // Always return to the existing picker for review, even for one automatic selection.
        setStage("select");
        return;
      }

      if ((!generating && mode !== "mock") || !admission.current) return;
      const selections: PhotoSelection[] = [];
      for (const photo of photos) {
        const selection = selectionFor(photo);
        if (!selection) return setStage("select");
        selections.push(selection);
      }
      // Each explicit submission gets a new run. Keep neither credential for a later attempt.
      const approval = admission.current;
      admission.current = null;
      setStage("validating");
      const body = await makeBatch(quiz, selections, files, signal);
      if (signal.aborted) return;
      const grant = await preflight(body, approval, signal, generating);
      if (signal.aborted) return;
      setStage("reporting");
      const { response, value } = await requestReport(body, grant, signal, generating);
      if (signal.aborted) return;
      // This server returns 422 only for checks that finish before any OpenAI request.
      if (generating && response.status === 422) setMode({ personal: "ready" });
      if (response.status === 422 && hasFields(value, ["state", "reason", "photo"]) && value.state === "rejected"
        && (value.reason === "selection" || value.reason === "rejected" ||
          value.reason === "png-too-large" || value.reason === "batch-too-large" || value.reason === "conversion-timeout")
        && typeof value.photo === "number" && Number.isInteger(value.photo) && value.photo >= 1 && value.photo <= photos.length) {
        if (value.reason === "conversion-timeout") {
          setFailure(`Photo ${value.photo} took too long to convert. Nothing was sent to OpenAI. Confirm permission to try again.`);
        } else if (value.reason === "batch-too-large") {
          setOversizedBatch(photos.map(photo => photo.id));
        } else {
          replaceItem({ ...photos[value.photo - 1], problem: value.reason });
        }
        setStage("select");
        return;
      }
      if (!response.ok) throw new Error();
      const story = storyFromReply(value, quiz, selections.map(({ frame }) => frame));
      selections.forEach((selection, index) => rememberFocus(files[index], selection));
      setReviewed(story);
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof SessionExpired) {
        invalidate();
        if (generating) setMode({ personal: "unavailable" });
        setExpired(true);
      } else {
        if (error instanceof PermissionRequired) invalidate();
        setFailure(reportMessage(error));
      }
      setStage("select");
    } finally {
      if (run.current === controller) run.current = null;
    }
  }

  return (
    <section className={`bounds ${styles.step}`} data-state={stage}>
      <form className="panel" onSubmit={event => {
        event.preventDefault();
        if (selecting) void start();
      }}>
        <div className={styles.title}>
          <span aria-hidden="true">{step}</span>
          <h1 tabIndex={-1} ref={heading}>
            {selecting ? reviewing ? <>Review <em>photos</em></> : <>Upload <em>photos</em></> : <>One <em>moment.</em></>}
          </h1>
        </div>
        {selecting && <>
          {!reviewing && <p className={styles.guidance}>
            The Red Flag works best if the photos of the subject are genuine and give us an insight as to what kind of person the target is. We don’t want selfies where you mog the camera. <strong>Show us who you really are!</strong>
          </p>}
          {failure && <p className={styles.failure} role="alert">{failure}</p>}
          {batchTooLarge && <p className={styles.failure} role="alert">
            These photos exceed 60 MiB after PNG conversion. Remove or replace a photo.
          </p>}
          {personal && personal !== "ready" && (
            <div className={styles.note} role="status">
              {!failure && !expired && <p>{personalStatus[personal]}</p>}
              <button type="button" className={styles.retry} disabled={checking}
                onClick={checkAgain}>Check again</button>
            </div>
          )}
          <PhotoPicker files={files} checking={checking} setChecking={setChecking} onChange={next => {
            invalidate();
            setPhotos(reviewFiles(next, photos));
          }} review={reviewing ? index => (
            <PhotoReview photo={photos[index]} number={index + 1} checking={checking}
              canRetry={consent}
              onChoose={face => selectSubject(photos[index], photos[index].selected === face ? null : face)}
              onMark={point => selectSubject(photos[index], null, point)}
              onRetry={() => void start(photos[index])} />
          ) : undefined} />
          {files.length > 0 && canCheck ? (
            <>
              {expired && <p role="alert">Your session expired. Confirm permission again.</p>}
              {onDevice ? (
                <p id="photo-notice" className={styles.disclosure}>{personal === "ready" ? <>
                  <strong>{personalNotice}</strong> when you choose Generate. OpenAI uses the full photos, answers and any group or manual selections to prepare and review your Wrapped.
                </> : localNotice}</p>
              ) : <PhotoDisclosure />}
              <label className={styles.consent}>
                <input type="checkbox" required aria-describedby="photo-notice" checked={consent}
                  onChange={event => event.target.checked ? setConsent(true) : invalidate()} />
                <span><strong>I have permission to use these photos</strong><br />Everyone shown is 18+ and agreed to this processing.</span>
              </label>
              {(pending.length > 0 || mode === "mock") && (
                <button className="pill next" type="submit" disabled={checking || !consent || (!pending.length && !ready)}>
                  {onDevice ? "Check photos on this device" : pending.length ? "Analyze photos" : "Continue"}
                  <ArrowRight size={20} />
                </button>
              )}
              {personal === "ready" && reviewing && !checking && (!ready || !consent) && (
                <>
                  <p className={styles.note} id="generate-help" role="status">
                    {missingSubjects.length > 0
                      ? `Select a person in ${missingSubjects.length === 1 ? "Photo" : "Photos"} ${new Intl.ListFormat("en").format(missingSubjects.map(String))}. Tap the person or choose a numbered face.`
                      : batchTooLarge ? "Remove or replace a photo to reduce the total size."
                      : pending.length ? "Check the remaining photos before generating."
                      : !ready ? "Resolve the photo warnings above before generating."
                      : "Confirm photo permission above to review your selections."}
                  </p>
                  <button type="button" className="pill next" disabled aria-describedby="generate-help">
                    Generate <ArrowRight aria-hidden size={20} />
                  </button>
                </>
              )}
              {personal === "ready" && ready && consent && !checking && (
                <PersonalReview quiz={quiz} photos={photos} onGenerate={() => void start(undefined, true)} />
              )}
              {mode === "local" && ready && (
                <p className={styles.note} role="status">Photo review complete. Report generation is unavailable.</p>
              )}
            </>
          ) : (
            <p className={styles.note} role="status">{!mode ? "Checking availability…"
              : personal === "ready" ? "Private review. Only Generate sends photos for analysis."
              : onDevice ? localNotice
              : mode === "mock" ? "No photos are sent to OpenAI."
              : "Preview only. No uploads or reports are available."}</p>
          )}
          {mode === "preview" && <button type="button" className="pill next" onClick={checkAgain}>Check again</button>}
        </>}
        {!selecting && (waiting
          ? <ReportWait ready={!!reviewed} onFinish={() => { if (reviewed) onDone({ story: reviewed, files, quiz }); }} />
          : <p role="status" className="hint">{progress[stage]}</p>)}
        <div className={styles.footer}>
          <button type="button" onClick={selecting ? onBack : reset}>
            <ArrowLeft size={18} /> {selecting ? "Back" : "Cancel"}
          </button>
        </div>
      </form>
    </section>
  );
}
