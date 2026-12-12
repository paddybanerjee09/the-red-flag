import { useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";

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

type PhotoPickerProps = {
  file: File | null;
  onChange: (file: File | null) => void;
  subject: string;
};

export function PhotoPicker({ file, onChange, subject }: PhotoPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<HTMLImageElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { pending.current = null; }, []);

  async function choose(photo: File) {
    pending.current = null;
    setChecking(false);
    setError("");
    if (!/^image\/(png|jpeg|webp|avif)$/i.test(photo.type)) {
      setError("Choose a JPG, PNG, WebP or AVIF photo.");
      return;
    }
    const image = new Image();
    const url = URL.createObjectURL(photo);
    pending.current = image;
    setChecking(true);
    try {
      image.src = url;
      await image.decode();
      if (pending.current === image) onChange(photo);
    } catch {
      if (pending.current === image) setError("This photo couldn’t open. Try another image.");
    } finally {
      URL.revokeObjectURL(url);
      if (pending.current === image) {
        setChecking(false);
        pending.current = null;
      }
    }
  }

  return (
    <>
      <p className="hint">A clear photo showing the subject’s face, posture (optional), and outfit improves your results.</p>
      <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          if (photo) void choose(photo);
          event.target.value = "";
        }} />
      <button type="button" className="dropzone" data-dragging={dragging}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const photo = event.dataTransfer.files[0];
          if (photo) void choose(photo);
        }}>
        {file ? (
          <div className="photo-frame"><Portrait file={file} /></div>
        ) : <ImagePlus size={42} />}
        <span>{file && <RefreshCw size={18} />}{file ? "Replace photo" : "Choose a photo"}</span>
        <small>{dragging ? "Drop here" : "or drag and drop here"}</small>
      </button>
      <div className="privacy">
        <span>For {subject} Wrapped. Stays in this tab.</span>
        {file && <button type="button" onClick={() => {
          pending.current = null;
          setChecking(false);
          setError("");
          onChange(null);
        }}><Trash2 size={16} /> Remove</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="pill next" type="submit" disabled={checking}>
        {checking ? "Opening photo…" : file ? "Use this photo" : "Continue without a photo"}
      </button>
    </>
  );
}
