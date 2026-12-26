import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import styles from "./ProblemDialog.module.css";

const categories = ["Technical issue", "Inappropriate result", "Unauthorized photo use", "Safety concern"];
const limit = 500;

// Keep the draft in the controls. Unmounting the form discards it without building a payload.
function ProblemForm({ onComplete }: { onComplete: () => void }) {
  const [chosen, setChosen] = useState(false);
  const [length, setLength] = useState(0);

  return (
    <form className={styles.form} method="dialog" autoComplete="off" onSubmit={event => {
      event.preventDefault();
      if (chosen && length <= limit && event.currentTarget.checkValidity()) onComplete();
    }}>
      <fieldset>
        <legend>Category</legend>
        {categories.map(category => (
          <label className={styles.choice} key={category}>
            <input type="radio" name="category" value={category} required onChange={() => setChosen(true)} />
            {category}
          </label>
        ))}
      </fieldset>
      <div className={styles.details}>
        <div className={styles.row}>
          <label htmlFor="problem-description">Description <span>(optional)</span></label>
          <span className={styles.count}>{length}/{limit}</span>
        </div>
        <p id="problem-guidance">Leave out names, contact details and links.</p>
        <textarea id="problem-description" aria-describedby="problem-guidance" maxLength={limit}
          rows={3} autoComplete="off" autoCorrect="off" spellCheck={false}
          onChange={event => setLength(event.currentTarget.value.length)} />
      </div>
      <button className={`pill ${styles.action}`} type="submit" disabled={!chosen || length > limit}>
        Test submission <ArrowRight aria-hidden size={19} />
      </button>
    </form>
  );
}

export function ProblemDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  const [complete, setComplete] = useState(false);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    heading.current?.focus();
    return () => modal.close();
  }, []);

  useLayoutEffect(() => {
    if (complete) done.current?.focus();
  }, [complete]);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="problem-title" aria-describedby="problem-notice"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <div className={styles.row}>
        <h2 id="problem-title" ref={heading} tabIndex={-1}>Report a problem</h2>
        {!complete && (
          <button type="button" className="circle" aria-label="Close" onClick={onClose}><X aria-hidden /></button>
        )}
      </div>
      {complete ? (
        <>
          <p id="problem-notice" role="status">Test complete. Nothing was sent or saved.</p>
          <button ref={done} type="button" className={`pill ${styles.action}`}
            aria-describedby="problem-notice" onClick={onClose}>Close</button>
        </>
      ) : (
        <>
          <p id="problem-notice"><strong>Local preview.</strong> No one will receive this report.</p>
          <ProblemForm onComplete={() => setComplete(true)} />
        </>
      )}
    </dialog>
  );
}
