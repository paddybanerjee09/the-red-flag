import { useState } from "react";
import { preparedSize } from "./portrait";
import { ArrowRight } from "lucide-react";
import { relationshipLabel, type QuizSummary } from "../lib/photo/context";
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
      <details>
        <summary id="submission-title">Review answers and {photos.length === 1 ? "selection" : "selections"}</summary>
        <dl>
          <dt>First name</dt><dd><bdi>{quiz.name}</bdi></dd>
          <dt>Age</dt><dd>{quiz.age}</dd>
          <dt>Gender</dt><dd>{quiz.gender}</dd>
          <dt>Into</dt><dd>{quiz.attraction}</dd>
          <dt>Relationship</dt><dd>{relationshipLabel(quiz.relationship)}</dd>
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
        <p>Your private server checks your adult confirmation and prepares full PNG images, including everyone in the background. OpenAI receives them with your answers, framing and brightness for input counting and writing. Only group and manual selections include a position. The editor reviews the writing and observations.</p>
      </details>
      <label className={styles.consent}>
        <input data-personal-consent type="checkbox" autoComplete="off" checked={shared}
          onChange={event => setShared(event.target.checked)} />
        Everyone shown agreed to share the full photos and answers with OpenAI for a report I’ll see.
      </label>
      <aside className={styles.operator}>
        <strong>Private operator</strong>
        <label className={styles.consent}>
          <input data-personal-grant type="checkbox" autoComplete="off" checked={grant}
            onChange={event => setGrant(event.target.checked)} />
          I verified grant coverage for both passes at standard rates, with no competing use, paid balance, auto-recharge or billed fallback.
        </label>
      </aside>
      <button type="button" className="pill next" disabled={!enabled}
        onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
        onClick={() => { if (enabled) onGenerate(); }}>
        Generate <ArrowRight aria-hidden size={20} />
      </button>
    </section>
  );
}
