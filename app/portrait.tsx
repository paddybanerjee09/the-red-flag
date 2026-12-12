import { useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { CameraButton } from "./Camera";

export function Portrait({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // User-selected images stay in the browser, outside Next's image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt="Selected portrait" />;
}

const limit = 5;

async function readable(file: File) {
  if (!/^image\/(png|jpeg|webp|avif)$/i.test(file.type)) return false;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return true;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

type PhotoPickerProps = {
  files: File[];
  onChange: (files: File[]) => void;
  subject: string;
};

export function PhotoPicker({ files, onChange, subject }: PhotoPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { pending.current = false; }, []);

  async function choose(selected: File[], replace?: number) {
    if (pending.current || !selected.length) return;
    const available = replace === undefined ? limit - files.length : 1;
    if (selected.length > available) {
      setError("You can add up to five photos. Select fewer files or remove a photo first.");
      return;
    }
    pending.current = true;
    setChecking(true);
    setError("");
    const next = [...files];
    for (const file of selected) {
      const valid = await readable(file);
      if (!pending.current) return;
      if (!valid) {
        setError("Some files couldn’t open. Choose JPG, PNG, WebP or AVIF photos.");
      } else if (replace === undefined) {
        next.push(file);
      } else {
        next[replace] = file;
      }
    }
    onChange(next);
    pending.current = false;
    setChecking(false);
  }

  return (
    <>
      <p className="hint">Take or upload one to five clear photos of the same person. A variety of <strong>poses and angles</strong> can help with the prediction. Include a clear view of their face and outfit.</p>
      <div className="privacy">
        <span>For {subject} Wrapped. Photos stay in this tab.</span>
        <strong aria-live="polite">{files.length}/5</strong>
      </div>
      <div className="gallery">
        {files.map((file, index) => (
          <div className="photo-frame" key={index}>
            <Portrait file={file} />
            <div>
              <label title="Replace photo">
                <RefreshCw size={17} />
                <input type="file" disabled={checking} aria-label={"Replace photo " + (index + 1)}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(event) => {
                    void choose(Array.from(event.target.files ?? []), index);
                    event.target.value = "";
                  }} />
              </label>
              <button type="button" disabled={checking} aria-label={"Remove photo " + (index + 1)}
                onClick={() => {
                  setError("");
                  onChange(files.filter((_, position) => position !== index));
                }}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
      </div>
      {files.length < limit && (
        <button type="button" className="dropzone" data-dragging={dragging} disabled={checking}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void choose(Array.from(event.dataTransfer.files));
          }}>
          <ImagePlus size={36} />
          <span>{files.length ? "Add more photos" : "Choose photos"}</span>
          <small>{dragging ? "Drop here" : "or drag and drop here"}</small>
        </button>
      )}
      {files.length < limit && <CameraButton disabled={checking} onPhoto={file => void choose([file])} />}
      <input hidden multiple ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(event) => {
          void choose(Array.from(event.target.files ?? []));
          event.target.value = "";
        }} />
      {error && <p role="alert">{error}</p>}
      <button className="pill next" type="submit" disabled={checking || !files.length}>
        {checking ? "Opening photos…" : "Continue"}
      </button>
    </>
  );
}
