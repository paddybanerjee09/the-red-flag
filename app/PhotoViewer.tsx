import { useLayoutEffect, useRef } from "react";
import { Image as ImageIcon, X } from "lucide-react";
import { Portrait } from "./portrait";
import type { PhotoSource } from "../lib/photo/references";

type LabelsProps = {
  sources: PhotoSource[];
  onOpen: (source: PhotoSource) => void;
};

export function PhotoLabels({ sources, onOpen }: LabelsProps) {
  if (!sources.length) return null;
  return <span className="photo-labels">
    {sources.map(source => (
      <button type="button" key={source.photo} aria-haspopup="dialog" onClick={event => {
        // Touch does not always focus the opener before the browser saves it.
        event.currentTarget.focus({ preventScroll: true });
        onOpen(source);
      }}>
        <ImageIcon size={16} aria-hidden="true" />Photo {source.photo}
      </button>
    ))}
  </span>;
}

type ViewerProps = {
  file: File;
  source: PhotoSource;
  onDismiss: () => void;
};

export function PhotoViewer({ file, source, onDismiss }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  return <dialog ref={dialog} className="photo-viewer" aria-labelledby="photo-heading"
    aria-describedby="photo-details" onCancel={event => { event.preventDefault(); onDismiss(); }}>
    <header>
      <h2 id="photo-heading">Photo {source.photo}</h2>
      <button type="button" className="circle" aria-label="Close photo" onClick={onDismiss}><X /></button>
    </header>
    <Portrait file={file} />
    <ul id="photo-details">
      {source.details.map(detail => <li key={detail}>{detail}</li>)}
    </ul>
  </dialog>;
}
