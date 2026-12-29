import { Check, Maximize2, RefreshCw } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import type { Point } from "../lib/photo/context";
import { selectionFor, type ReviewPhoto } from "../lib/vision/review";
import { Portrait } from "./portrait";
import styles from "./PhotoStep.module.css";

const feedback = {
  technical: "Photo check unavailable. Try again.",
  empty: "This photo appears blank. Replace or remove it.",
  permission: "Use a photo of consenting adults only.",
  selection: "Face selection could not be confirmed. Try again.",
  rejected: "Choose another photo.",
  "png-too-large": "This photo exceeds 20 MB after PNG conversion. Replace or remove it.",
  unavailable: "Photo analysis is unavailable. Please try again in a moment.",
};

type Props = {
  photo: ReviewPhoto;
  number: number;
  checking: boolean;
  canRetry: boolean;
  onChoose: (index: number) => void;
  onMark: (point: Point) => void;
  onRetry: () => void;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const center = { x: 0.5, y: 0.5 };

export function PhotoReview(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const label = "Photo " + props.number;
  return <>
    <button className={styles.enlarge} aria-label={"Enlarge photo " + props.number} type="button"
      aria-haspopup="dialog" disabled={props.checking} onClick={() => {
        setExpanded(true);
        dialog.current?.showModal();
      }}>
      {label} <Maximize2 size={16} aria-hidden />
    </button>
    <Selection {...props} expanded={false} />
    <dialog ref={dialog} className={styles.zoom} aria-label={label} onClose={() => setExpanded(false)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><strong>{label}</strong>
          <button type="button" onClick={() => dialog.current?.close()}>Done</button>
        </header>
        {expanded && <Selection {...props} expanded />}
      </div>
    </dialog>
  </>;
}

function Selection({ photo, number, checking, canRetry, onChoose, onMark, onRetry, expanded }: Props & { expanded: boolean }) {
  const { check, selected, manual } = photo;
  const faces = check?.status === "ready" ? check.faces : [];
  const ready = selectionFor(photo) !== null;
  const problem = photo.problem ?? (check?.status === "error" ? check.reason : undefined);
  const retry = problem === "technical" || problem === "selection" || problem === "unavailable";
  const canMark = check?.status === "ready" && (!problem || problem === "selection");
  const help = (expanded ? "zoom-help-" : "marker-help-") + number;

  function markPhoto(event: MouseEvent<HTMLButtonElement>) {
    // Both the full-image button and the rings use the same upright image bounds.
    if (!event.detail) return onMark(manual ?? center);
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (rect?.width && rect.height) onMark({
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height),
    });
  }

  return (
    <div className={styles.review}>
      <div className={styles.mat}><div className={styles.image}>
        <Portrait file={photo.file} />
        {canMark && (
          <button type="button" className={styles.target} data-manual-target disabled={checking}
            aria-label={"Mark the person in photo " + number} aria-describedby={help}
            onClick={markPhoto}
            onKeyDown={event => {
              const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
              const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
              if (!dx && !dy) return;
              event.preventDefault();
              const step = event.shiftKey ? 0.1 : 0.01;
              const { x, y } = manual ?? center;
              onMark({ x: clamp(x + dx * step), y: clamp(y + dy * step) });
            }}>
            <span id={help} className="visually-hidden">
              Tap the person or press Enter to place a marker. Move it with the arrow keys.
              Hold Shift for larger steps.
            </span>
          </button>
        )}
        {faces.map(({ region }, i) => (
          <button type="button" key={i} data-ring={i + 1} className={styles.ring}
            style={{ left: region.x * 100 + "%", top: region.y * 100 + "%",
              width: region.width * 100 + "%", height: region.height * 100 + "%" }}
            tabIndex={-1} aria-label={"Select face " + (i + 1)} aria-pressed={selected === i}
            disabled={checking || !canMark} onClick={event => {
              // Allow precise placement even if a suggestion covers most of the photo.
              const adjusting = manual && manual.x >= region.x && manual.x <= region.x + region.width &&
                manual.y >= region.y && manual.y <= region.y + region.height;
              if (event.detail && (selected === i || adjusting)) markPhoto(event);
              else onChoose(i);
            }}>
            <span>{i + 1}</span>
          </button>
        ))}
        {manual && <span aria-hidden="true" data-manual-marker className={styles.marker}
          style={{ left: manual.x * 100 + "%", top: manual.y * 100 + "%" }} />}
      </div></div>
      <div className={styles.details}>
        {problem ? <p className={styles.error} role="alert">{feedback[problem]}</p> :
          !check ? <p>To check</p> : <p role="status" className={ready ? styles.ready : styles.attention}>
            {ready ? <><Check size={18} aria-hidden /> Ready</> :
              faces.length ? "Select the person for this photo." : "Tap the person you mean."}
          </p>}
        {faces.length > 0 && (
          <div className={styles.numbers} role="group" aria-label={"Faces in photo " + number}>
            {faces.map((_, i) => (
              <button type="button" key={i} aria-pressed={selected === i} disabled={checking || !canMark}
                aria-label={"Face " + (i + 1)} onClick={() => onChoose(i)}>{i + 1}</button>
            ))}
          </div>
        )}
        {expanded && canMark && !problem && (manual || faces.length > 0) &&
          <p>{manual ? "Tap again to move the marker." : "Tap the photo to mark someone else."}</p>}
        <span className="visually-hidden" aria-live="polite">
          {manual && `Marker at ${Math.round(manual.x * 100)}% from the left and ${Math.round(manual.y * 100)}% from the top.`}
        </span>
        {!expanded && retry && <button type="button" className={styles.retry} disabled={!canRetry || checking} onClick={onRetry}>
          <RefreshCw size={16} aria-hidden /> Retry
        </button>}
      </div>
    </div>
  );
}
