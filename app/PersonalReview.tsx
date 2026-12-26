import { useState } from "react";
import { preparedSize } from "./portrait";
import { ArrowRight } from "lucide-react";
import type { QuizSummary } from "../lib/photo/context";
import { selectionFor, type ReviewPhoto } from "../lib/vision/review";
import styles from "./PhotoStep.module.css";

type Props = {
  quiz: QuizSummary;
  photos: ReviewPhoto[];
  onGenerate: () => void;
};

// Mounted only for a reviewed selection. Changing a file, face or permission clears both confirmations.
export function PersonalReview({ quiz, photos, onGenerate }: Props) {
  const [shared, setShared] = useState(false);
  const [grant, setGrant] = useState(false);
  const enabled = shared && grant;
  return (
    <section data-personal-review aria-labelledby="submission-title" className={styles.personal}>
      <p className={styles.eyebrow}>Private session</p>
      <h2 id="submission-title">Review before sending</h2>
      <dl>
        <dt>First name</dt><dd><bdi>{quiz.name}</bdi></dd>
        <dt>Age</dt><dd>{quiz.age}</dd>
        <dt>Gender</dt><dd>{quiz.gender}</dd>
        <dt>Into</dt><dd>{quiz.attraction}</dd>
        <dt>Relationship</dt><dd>{quiz.relationship}</dd>
      </dl>
      <ol>
        {photos.map((photo, index) => {
          const selection = selectionFor(photo);
          if (!selection) return null;
          const { frame } = selection;
          const located = selection.region === null || frame.faces > 1;
          return (
            <li key={photo.id}>
              <strong>Photo {index + 1}</strong> · {photo.selected === null ? "Manual selection" : `Face ${photo.selected + 1} of ${frame.faces}`}
              <br />{frame.framing[0].toUpperCase() + frame.framing.slice(1)} · {frame.brightness} light
              {located && <> · Position included</>}
              {preparedSize(photo.file) && <><br />Full-frame copy · {preparedSize(photo.file)}</>}
            </li>
          );
        })}
      </ol>
      <p>Generate sends the photos shown above, your answers, adult confirmation and subject selections
        to The Red Flag’s private server on this device. Detection can be wrong. It cannot verify age or identity.</p>
      <p>OpenAI receives each full photo as a PNG, including everyone in the background, along with all
        five answers, framing and brightness. For groups and manual selections, it also receives the selected
        position as percentages from the top left. A single automatic selection has no position attached.</p>
      <p>OpenAI receives these inputs for a token count and again for one Cheater Wrapped if the
        estimate fits <strong>US$0.02</strong>. This device limits estimates to US$0.50 per UTC day and
        US$10 per credit cycle. Only you see the result here. There is no automatic retry.</p>
      <label className={styles.consent}>
        <input data-personal-consent type="checkbox" autoComplete="off" checked={shared}
          onChange={event => setShared(event.target.checked)} />
        Everyone shown is 18 or older and agreed to share these full photos and answers with OpenAI
        for a report I’ll see.
      </label>
      <label className={styles.consent}>
        <input data-personal-grant type="checkbox" autoComplete="off" checked={grant}
          onChange={event => setGrant(event.target.checked)} />
        I verified this project has at least US$0.02 in grant credits reserved for this run, with
        standard pricing and no surcharge, competing use, paid balance, auto-recharge or billed fallback.
      </label>
      <button type="button" className="pill next" disabled={!enabled}
        onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
        onClick={() => { if (enabled) onGenerate(); }}>
        Generate <ArrowRight aria-hidden size={20} />
      </button>
    </section>
  );
}
