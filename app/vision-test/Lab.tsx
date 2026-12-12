"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, LockKeyhole, RefreshCw, ScanFace, Trash2, X } from "lucide-react";
import { Wordmark } from "../artwork";
import { CameraButton } from "../Camera";
import { MAX_PHOTOS, type Analysis, type Reference } from "../../lib/vision/types";
import { defaults, layerNames, type Layers } from "./layers";
import { usePhotos } from "./usePhotos";
import { Viewport } from "./Viewport";
import { Inspector, type Panel } from "./Inspector";
import s from "./Lab.module.css";

export default function Lab() {
  const { photos, current, setActive, notice, add, remove } = usePhotos();
  const picker = useRef<HTMLInputElement>(null);
  const replacement = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [layers, setLayers] = useState(defaults);
  const [panel, setPanel] = useState<Panel>("Measures");
  const completed = photos.flatMap(p => p.result ? [p.result] : []);

  return (
    <main className={s.lab}
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        add(Array.from(event.dataTransfer.files));
      }}
    >
      <div className={s.brand}>
        <Wordmark />
        <span className={s.tag}>DEV ONLY</span>
        <span className={s.privacy}><LockKeyhole size={14} /> On device</span>
      </div>
      <div className={s.heading}>
        <h1>Vision lab<span>.</span></h1>
        <div className={s.actions}>
          {!!photos.length && <button type="button" onClick={() => remove()}>Clear all</button>}
          <CameraButton disabled={photos.length >= MAX_PHOTOS} onPhoto={file => add([file])} />
          <button type="button" className={s.primary} disabled={photos.length === MAX_PHOTOS}
            onClick={() => picker.current?.click()}>
            <ImagePlus size={18} /> Add photos
          </button>
        </div>
      </div>
      <input ref={picker} hidden type="file" aria-label="Choose photos" multiple accept="image/jpeg,image/png,image/webp"
        onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
      <input ref={replacement} hidden type="file" aria-label="Choose replacement" accept="image/jpeg,image/png,image/webp"
        onChange={event => {
          if (current && event.target.files?.length) add([event.target.files[0]], current);
          event.target.value = "";
        }} />

      {notice && <p role="status" className={s.warning}>{notice}</p>}
      {dragging && <div className={s.drop}>Drop to add photos</div>}
      {!current ? (
        <button type="button" className={s.empty} onClick={() => picker.current?.click()}>
          <ScanFace size={72} strokeWidth={1.35} />
          <strong>Drop photos here</strong>
          <span>1–5 photos · JPEG, PNG or WebP</span>
          <span className={s.primary}>Choose files</span>
        </button>
      ) : (
        <>
          <div className={s.strip}>
            <div className={s.thumbnails} aria-label="Photos">
              {photos.map((p, i) => (
                <button key={p.id} type="button" aria-pressed={current.id === p.id}
                  aria-label={`Photo ${i + 1} · ${p.file.name}`} onClick={() => setActive(p.id)}
                  style={p.result ? { backgroundImage: `url("${p.url}")` } : undefined}>
                  <span>{p.error ? "!" : i + 1}</span>
                </button>
              ))}
            </div>
            <span className={s.counter} aria-live="polite">{photos.length} / {MAX_PHOTOS}</span>
            <div className={s.actions}>
              <button type="button" onClick={() => replacement.current?.click()}><RefreshCw size={16} /> Replace</button>
              <button type="button" onClick={() => remove(current)}><Trash2 size={16} /> Remove</button>
            </div>
          </div>
          {current.result ? (
            <Inspection key={current.id} result={current.result} url={current.url} completed={completed}
              layers={layers} setLayers={setLayers} panel={panel} setPanel={setPanel} />
          ) : (
            <div className={s.empty} role="status">
              {current.error ? <><X size={48} /><span>{current.error}</span>
                <button type="button" className={s.primary} onClick={() => add([current.file], current)}>Retry</button>
              </> : <><ScanFace size={56} /><strong>Processing locally…</strong>
                <span>{completed.length} of {photos.length} analysed</span></>}
            </div>
          )}
        </>
      )}
      <p className={s.foot}>MediaPipe · Face Landmarker + Pose Landmarker Full · IMAGE mode<br />
        Photos and results stay in this tab. Clear all or close it to release them.</p>
    </main>
  );
}

function Inspection({ result, completed, url, layers, setLayers, panel, setPanel }: {
  result: Analysis; completed: Analysis[]; url: string; layers: Layers; setLayers: (layers: Layers) => void;
  panel: Panel; setPanel: (panel: Panel) => void;
}) {
  const [selected, setSelected] = useState<Reference[]>([]);
  const [hover, setHover] = useState<Reference | null>(null);
  const [measureId, setMeasureId] = useState<string>();
  const measurement = result.measurements.find(item => item.id === measureId);
  function select(ref: Reference) {
    setPanel("Points");
    setMeasureId(undefined);
    const others = selected.filter(p => p.kind !== ref.kind || p.person !== ref.person || p.index !== ref.index);
    if (others.length !== selected.length) setSelected(others);
    else setSelected(selected.length === 3 ? [ref] : [...selected, ref]);
  }

  return (
    <div className={s.workspace}>
      <section className={s.workbench} aria-label="Photo viewer">
        <div className={s.stage}>
          <Viewport url={url} result={result} layers={layers} selected={selected}
            onSelect={select} onHover={ref => setHover(panel === "Points" ? ref : null)} measurement={measurement} />
        </div>
        <div className={s.legend}>
          <span>Face</span><span>Body</span><span>Selection</span>
          <span>{result.width} × {result.height}</span>
        </div>
        <div className={s.layers} aria-label="Overlays">
          {(Object.keys(layerNames) as (keyof Layers)[]).map(key => (
            <button key={key} type="button" aria-pressed={layers[key]} onClick={() => setLayers({ ...layers, [key]: !layers[key] })}>
              <span>{layers[key] && <Check size={13} strokeWidth={3} />}</span>{layerNames[key]}
            </button>
          ))}
        </div>
      </section>
      <Inspector result={result} completed={completed} panel={panel} setPanel={setPanel}
        selected={selected} hover={hover} select={select} clear={() => setSelected([])}
        measureId={measureId} chooseMeasure={id => {
          setSelected([]);
          setMeasureId(id === measureId ? undefined : id);
          if (!layers.lines) setLayers({ ...layers, lines: true });
        }} />
    </div>
  );
}
