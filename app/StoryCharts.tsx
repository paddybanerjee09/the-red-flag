import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, LockKeyhole } from "lucide-react";
import { Evidence, type EvidenceProps } from "./PhotoViewer";
import { renderText, type Low } from "./story";

type Chart = {
  shown: boolean;
  reveal: () => void;
};

export function Comparison({ shown, reveal, story }: Chart & { story: Low }) {
  return <div className="comparison">
    {(["Willingness", "Opportunity"] as const).map((label, i) => {
      const value = i ? story.opportunity : story.willingness;
      return <div key={label} className="bar">
        <p>{label}<strong>{shown ? value + "%" : "?"}</strong></p>
        <div aria-hidden="true"><i key={String(shown)} style={{ scale: shown ? value / 100 + " 1" : ".5 1" }} /></div>
      </div>;
    })}
    {!shown && <button type="button" className="chart-action" onClick={reveal}><LockKeyhole size={18} /> Lock in opportunity</button>}
  </div>;
}

const colors = ["#ff70af", "#66efba", "#a88aff", "#ff7433", "#fff1d6", "#ffe32c"];

export function Breakdown({ shown, reveal, story, selected, onSelect }: Chart & {
  story: Extract<EvidenceProps["story"], Low>;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const parts = story.breakdown;
  return <div className="breakdown">
    <div className="disc">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {shown ? parts.map(({ percent, label }, index) => {
          const previous = parts.slice(0, index).reduce((total, part) => total + part.percent, 0);
          return <circle key={label} cx="50" cy="50" r="25" fill="none" stroke={colors[index]}
            pathLength="100" strokeWidth="50" strokeDasharray={`${percent} 100`} strokeDashoffset={-previous}
            transform="rotate(-90 50 50)" style={{ animationDelay: previous * 9 + "ms" }} />;
        }) : <circle cx="50" cy="50" r="49" fill="#ff70af" />}
      </svg>
      {shown ? <span style={{ background: colors[selected] }}>{parts[selected].percent}%</span>
        : <button type="button" aria-label="Reveal breakdown" onClick={reveal}>?</button>}
    </div>
    {shown ? <div className="slice-key" role="group" aria-label="Inspect a reason">
      {parts.map((part, i) => <button type="button" key={part.label} aria-pressed={selected === i}
        onClick={() => onSelect(i)}>
        <i style={{ background: colors[i] }} />{renderText(part.label, story.quiz)} <b>{part.percent}%</b>
      </button>)}
    </div> : <button type="button" className="chart-action" onClick={reveal}>Break it down</button>}
  </div>;
}

// Match the marker to SVG stroke distance, including the extra distance on
// steep segments. The static position is always the closing quote.
export function Demand({ shown, drawing, reveal, ...props }: Chart & EvidenceProps & { story: Low; drawing: boolean }) {
  const { demand, caption } = props.story;
  const end = demand.at(-1)!;
  const points = demand.map((value, i) => [100 * i / (demand.length - 1), 100 - value]);
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot((points[i][0] - points[i - 1][0]) * 1.85, points[i][1] - points[i - 1][1]));
  }
  const timing = (axis: number) => "linear(" + points.map((point, i) =>
    `${point[axis] / 100} ${100 * distances[i] / distances.at(-1)!}%`).join(", ") + ")";
  const Direction = end === demand[0] ? ArrowRight : end > demand[0] ? ArrowUpRight : ArrowDownRight;
  return <div className="market">
    <div className="trading-range">
      <span className="ceiling">100%</span><span className="floor">0%</span>
      {shown || drawing ? <>
        <svg viewBox="0 0 185 100" preserveAspectRatio="none" role="img"
          aria-label={`Demand from opening to close, ${demand.join("% → ")}%`}>
          <polyline points={points.map(([x, y]) => [x * 1.85, y]).join(" ")} pathLength="1" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <div className="market-point" style={{ "--x": timing(0), "--y": timing(1), "--last": 100 - end + "%" } as CSSProperties}>
          <Evidence {...props} marker numbers={[caption.photos[0]]} />
        </div>
      </> : <button type="button" className="chart-action" onClick={reveal}>Open the market</button>}
    </div>
    {shown && <p className="closing-quote">
      <span>Open<br />{demand[0]}%</span>
      <strong><Direction aria-hidden="true" />{end}%</strong>
      <span>Close</span>
    </p>}
  </div>;
}
