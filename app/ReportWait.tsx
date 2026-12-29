import { useEffect, useEffectEvent, useState } from "react";
import styles from "./PhotoStep.module.css";

const beats = [
  "Analyzing facial expressions…",
  "Cross referencing locations…",
  "Stereotyping subject…",
  "Looking for suspicious background characters…",
  "Focusing on their eyes… (the eyes don’t lie)",
  "Checking commitment levels…",
];

function shuffle() {
  const lines = [...beats];
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  return lines;
}

// These are independent beats, not estimates of network progress. The final
// bar stays indeterminate until the reviewed response passes client validation.
export function ReportWait({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const [lines] = useState(shuffle);
  const [count, setCount] = useState(1);
  const [final, setFinal] = useState(false);
  const next = useEffectEvent(() => {
    if (ready || count === lines.length) setFinal(true);
    else setCount(count + 1);
  });
  const done = useEffectEvent(onFinish);

  useEffect(() => {
    if (final) return;
    const timer = window.setTimeout(() => next(), 2400);
    return () => window.clearTimeout(timer);
  }, [count, final]);

  useEffect(() => {
    if (!final || !ready) return;
    const timer = window.setTimeout(() => done(), 2000);
    return () => window.clearTimeout(timer);
  }, [final, ready]);

  const last = "Finalizing wrapped";
  return (
    <div className={styles.wait}>
      <p role="status" className="visually-hidden">{final ? last : lines[count - 1]}</p>
      <ol aria-hidden="true">
        {lines.slice(0, count).map((line, index) =>
          <li key={line} data-beat={final || index < count - 1 ? "settled" : "active"}>
            {line}<i />
          </li>
        )}
        {final && <li data-beat={ready ? "final" : "pending"}>{last}<i /></li>}
      </ol>
    </div>
  );
}
