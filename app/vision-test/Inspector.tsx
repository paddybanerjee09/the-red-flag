import { useState } from "react";
import { aggregate } from "../../lib/vision/aggregation";
import { angle, distance2D, toPixels } from "../../lib/vision/geometry";
import type { Analysis, Reference } from "../../lib/vision/types";
import s from "./Lab.module.css";

const panels = ["Measures", "Points", "Model"] as const;
export type Panel = typeof panels[number];
type Props = {
  result: Analysis;
  completed: Analysis[];
  panel: Panel;
  setPanel: (panel: Panel) => void;
  selected: Reference[];
  hover: Reference | null;
  select: (ref: Reference) => void;
  clear: () => void;
  measureId?: string;
  chooseMeasure: (id: string) => void;
};

function fmt(value?: number | null, digits = 4, unit = "") {
  return value != null && Number.isFinite(value) ? value.toFixed(digits) + unit : "—";
}

export function Inspector(props: Props) {
  const { result, panel, setPanel } = props;
  const counts = [
    { label: "Face", people: result.face.faceLandmarks },
    { label: "Pose", people: result.pose.landmarks },
  ];
  return (
    <aside className={s.inspector} aria-label="Inspector">
      <div className={s.stats}>
        {counts.map(({ label, people }) => (
          <div key={label}>
            <strong>{people.length}</strong> {label}{people.length === 1 ? "" : "s"}
            <span>{people.reduce((sum, p) => sum + p.length, 0)} landmarks</span>
          </div>
        ))}
      </div>
      {!!result.warnings.length && <p className={s.warning} role="status">{result.warnings.join(" ")}</p>}
      <div className={s.tabs}>
        {panels.map(name => <button type="button" key={name} aria-pressed={panel === name}
          onClick={() => setPanel(name)}>{name}</button>)}
      </div>
      {panel === "Measures" && <Measures {...props} />}
      {panel === "Points" && <Points {...props} />}
      {panel === "Model" && <Model result={result} />}
    </aside>
  );
}

function Measures({ result, completed, chooseMeasure, measureId }: Props) {
  const summary = aggregate(completed.map(r => r.measurements));
  const available = result.measurements.filter(m => m.value !== null).length;
  return (
    <div className={s.measures}>
      <p>{available} of {result.measurements.length} available · {completed.length} analysed</p>
      {(["Face", "Expression", "Posture"] as const).map(group => (
        <section key={group}>
          <div className={s.columns}><h2>{group}</h2><span>Photo</span><span>Median</span><span>n</span></div>
          {result.measurements.filter(m => m.group === group).map(m => {
            const { median, count } = summary[m.id];
            const format = (v: number | null) => fmt(v, m.unit === "°" ? 1 : 3, m.unit);
            return (
              <button key={m.id} type="button" className={s.row} aria-pressed={m.id === measureId}
                onClick={() => chooseMeasure(m.id)}>
                <span>{m.label}</span><span>{format(m.value)}</span><span>{format(median)}</span><span>{count}</span>
                {m.reason && <small>{m.reason}</small>}
                {m.id === measureId && !m.reason && <small>{m.points.length
                  ? (m.group === "Expression" ? "Region anchors " : "Landmarks ") + m.points.map(p => "#" + p.index).join(" · ")
                  : "Derived from the face transformation matrix"}</small>}
              </button>
            );
          })}
        </section>
      ))}
      <p>n counts valid photos. A dash means unavailable. Select a row to see its landmarks.</p>
    </div>
  );
}

function locate(result: Analysis, ref: Reference) {
  return (ref.kind === "face" ? result.face.faceLandmarks : result.pose.landmarks)[ref.person][ref.index];
}

function Coordinates({ result, point, label }: { result: Analysis; point: Reference; label: string }) {
  const p = locate(result, point);
  const px = toPixels(p, result.width, result.height);
  return (
    <section className={s.coords}>
      <h3>{label} · {point.kind} {point.person + 1} · #{point.index}</h3>
      <dl>
        <dt>Normalized x, y</dt><dd>{fmt(p.x)}, {fmt(p.y)}</dd>
        <dt>Pixels x, y</dt><dd>{fmt(px?.x, 1)}, {fmt(px?.y, 1)}</dd>
        <dt>Depth z</dt><dd>{fmt(p.z)}</dd>
        <dt>Visibility</dt><dd>{fmt(point.kind === "face" && p.visibility === 0 ? null : p.visibility)}</dd>
        <dt>Presence</dt><dd>{fmt(p.presence)}</dd>
      </dl>
    </section>
  );
}

function Points({ result, selected, hover, select, clear }: Props) {
  const [source, setSource] = useState(0);
  const sources = [
    ...result.face.faceLandmarks.map((points, person) => ({ kind: "face" as const, person, points })),
    ...result.pose.landmarks.map((points, person) => ({ kind: "pose" as const, person, points })),
  ];
  const active = sources[source];
  const [a, b, c] = selected.map(p => toPixels(locate(result, p), result.width, result.height));
  if (!active) return <p>No landmarks to inspect in this photo.</p>;
  return (
    <div className={s.points}>
      <p>Select a point on the image or enter an index. Pick two for distance or three for the angle at B.</p>
      <form onSubmit={event => {
        event.preventDefault();
        const index = Number(new FormData(event.currentTarget).get("index"));
        select({ kind: active.kind, person: active.person, index });
      }}>
        <select aria-label="Landmark set" value={source} onChange={event => setSource(Number(event.target.value))}>
          {sources.map(({ kind, person }, i) => <option key={i} value={i}>{kind} {person + 1}</option>)}
        </select>
        <input type="number" aria-label="Landmark index" name="index" min={0}
          max={active.points.length - 1} required placeholder={`0–${active.points.length - 1}`} />
        <button type="submit">Select</button>
      </form>
      <div className={s.reading}>
        <strong aria-live="polite">
          {a && b ? (c ? "∠ABC " + fmt(angle(a, b, c), 2, "°") : "AB " + fmt(distance2D(a, b), 2, " px"))
            : selected.length + " / 3 selected"}
        </strong>
        <button type="button" onClick={clear} disabled={!selected.length}>Clear selection</button>
      </div>
      {hover && <Coordinates label="Hover" result={result} point={hover} />}
      {selected.map((point, i) => <Coordinates key={i} label={"ABC"[i]} result={result} point={point} />)}
      <p>Depth is a model-relative estimate. Measurements here use the 2D image plane. A dash means the model supplied no value.</p>
    </div>
  );
}

function Model({ result }: { result: Analysis }) {
  const [raw, setRaw] = useState(false);
  const { timings, face, pose } = result;
  return (
    <div className={s.model}>
      <dl>
        <dt>Model load · once</dt><dd>{fmt(timings.load, 1, " ms")}</dd>
        <dt>Face inference</dt><dd>{fmt(timings.face, 1, " ms")}</dd>
        <dt>Pose inference</dt><dd>{fmt(timings.pose, 1, " ms")}</dd>
        <dt>Total · this photo</dt><dd>{fmt(timings.total, 1, " ms")}</dd>
        <dt>Mean luma</dt><dd>{fmt(result.brightness, 1, " / 255")}</dd>
      </dl>
      <p>Total includes decoding and any model setup for this photo. Queue time is excluded.</p>
      {face.facialTransformationMatrixes.map((matrix, i) => (
        <section key={i}>
          <h3>Face {i + 1} · Transform</h3>
          <pre>{Array.from({ length: matrix.rows }, (_, row) =>
            Array.from({ length: matrix.columns }, (_, col) => fmt(matrix.data[col * matrix.rows + row]).padStart(9)).join(" ")
          ).join("\n")}</pre>
        </section>
      ))}
      <details onToggle={event => setRaw(event.currentTarget.open)}>
        <summary>Raw outputs · memory only</summary>
        {raw && <pre tabIndex={0}>{JSON.stringify({ face, pose }, null, 2)}</pre>}
      </details>
      {face.faceBlendshapes.map(({ categories }, i) => (
        <section key={i}>
          <h3>Face {i + 1} · {categories.length} blendshapes</h3>
          {categories.map(item => <div key={item.categoryName} className={s.coefficient}>
            <span>{item.categoryName}</span><span>{fmt(item.score, 5)}</span>
          </div>)}
        </section>
      ))}
      {!face.faceLandmarks.length && <p>No face transform or blendshapes available.</p>}
    </div>
  );
}
