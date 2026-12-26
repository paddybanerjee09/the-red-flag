import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { CameraButton } from "./Camera";
import { portraitFocus } from "./portraitFocus";
import { photoLimit as limit } from "../lib/photo/edition";
import {
  fitsPhoto, isStillPhoto, pickerEdge, pickerLimitMiB, pickerLimitMP, pickerPhoto, reviewCopySize, stillAccept,
} from "../lib/vision/still";

// Keep a single resource per file through card changes, replay and the end screen.
// The picker outside the player still releases each preview on removal.
const PlaybackURLs = createContext<Map<File, string> | null>(null);

export function PlaybackPortraits({ children }: { children: ReactNode }) {
  const [urls] = useState(() => new Map<File, string>());
  useEffect(() => () => {
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
  }, [urls]);
  return <PlaybackURLs.Provider value={urls}>{children}</PlaybackURLs.Provider>;
}

export function Portrait({ file, cropped = false }: { file: File; cropped?: boolean }) {
  const focus = cropped ? portraitFocus(file) : undefined;
  // The cover crop and any decorative zoom must share the same anchor.
  const anchor = focus && `${100 * focus.x}% ${100 * focus.y}%`;
  const image = useRef<HTMLImageElement>(null);
  const urls = useContext(PlaybackURLs);
  useEffect(() => {
    const url = urls?.get(file) ?? URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    if (urls) urls.set(file, url);
    else return () => URL.revokeObjectURL(url);
  }, [file, urls]);

  // Previews use local object URLs, outside Next's image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt="Selected portrait" data-right-edge={focus && focus.x > 0.74 ? "" : undefined}
    style={anchor ? { objectPosition: anchor, transformOrigin: anchor } : undefined} />;
}

// File identity keeps the disclosure with the correct preview through reorder and removal.
const prepared = new WeakMap<File, string>();
export const preparedSize = (file: File) => prepared.get(file);

async function preparePhoto(source: File): Promise<File | null> {
  const file = await pickerPhoto(source);
  if (!file) return null;
  let image: ImageBitmap | undefined;
  const canvas = document.createElement("canvas");
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = image;
    if (!fitsPhoto(width, height, true)) return null;
    const size = reviewCopySize(width, height, file);
    if (!size) return file;

    // Keep the entire upright frame, including transparency. The worker and
    // server both composite the reviewed pixels on white.
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, size.width, size.height);
    image.close();
    image = undefined;
    const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
    if (!png) return null;
    const copy = new File([png], "photo.png", { type: "image/png" });
    if (!await isStillPhoto(copy)) return null;
    prepared.set(copy, size.width + " × " + size.height);
    return copy;
  } catch {
    return null;
  } finally {
    image?.close();
    canvas.width = canvas.height = 0;
  }
}

type PhotoPickerProps = {
  local: boolean;
  files: File[];
  review?: (index: number) => ReactNode;
  checking: boolean;
  setChecking: (checking: boolean) => void;
  onChange: (files: File[]) => void;
};

export function PhotoPicker({ local, files, review, checking, setChecking, onChange }: PhotoPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { pending.current = false; }, []);

  async function choose(selected: File[], replace?: number) {
    if (pending.current || !selected.length) return;
    const available = replace === undefined ? limit - files.length : 1;
    if (selected.length > available) {
      setError("Select up to five photos. Remove a photo before adding another.");
      return;
    }
    pending.current = true;
    setChecking(true);
    setError("");
    const next = [...files];
    for (const source of selected) {
      const file = await preparePhoto(source);
      if (!pending.current) return;
      if (!file) {
        setError(`Choose a still photo up to ${pickerLimitMiB} MiB, ${pickerLimitMP} MP and ${pickerEdge.toLocaleString("en-US")} pixels per side. If it won’t open, export it as a JPG or PNG.`);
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
      <p className="hint">
        {review && files.length > 1
          ? "Check that the same person is selected in every photo. Tap a photo to correct the selection."
          : "Select one to five photos of the same person."}{" "}
        {local ? "Photos stay in this browser." : "Previews stay in this browser until submission."}
      </p>
      <div className="privacy">
        <span>
          JPG, PNG, WebP, GIF or BMP · AVIF, HEIC and HEIF where supported
          <br />{pickerLimitMiB} MiB · {pickerLimitMP} MP each
        </span>
        <strong aria-live="polite">{files.length}/5</strong>
      </div>
      {files.some(file => preparedSize(file)) && <p className="hint" role="status">
        Full-frame PNG copies are prepared on this device. Your originals stay unchanged.
      </p>}
      <div className="gallery" data-review={!!review}>
        {files.map((file, index) => (
          <div className="photo-frame" key={index} data-photo={index + 1} role="group" aria-label={"Photo " + (index + 1)}>
            {review ? review(index) : <Portrait file={file} />}
            <div className="photo-actions">
              <label title="Replace photo">
                <RefreshCw size={17} />
                <input type="file" disabled={checking} aria-label={"Replace photo " + (index + 1)}
                  accept={stillAccept}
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
      <input hidden multiple ref={input} type="file" aria-label="Choose photos" accept={stillAccept}
        onChange={(event) => {
          void choose(Array.from(event.target.files ?? []));
          event.target.value = "";
        }} />
      {error && <p role="alert">{error}</p>}
      {checking && <p role="status">Opening photos…</p>}
    </>
  );
}
