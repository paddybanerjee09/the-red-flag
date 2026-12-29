import { useLayoutEffect, useRef } from "react";
import { Maximize2, X } from "lucide-react";
import { Portrait } from "./portrait";
import { renderText, type Story } from "./story";

export type EvidenceProps = {
  story: Story;
  photos: File[];
  onOpen: (photo: number) => void;
};

export function Evidence({ numbers, photos, story, onOpen, marker = false }: EvidenceProps & {
  numbers: number[];
  marker?: boolean;
}) {
  if (!numbers.length) return null;
  return <div className={marker ? "market-marker" : "evidence"}>
    {numbers.map(photo => {
      const detail = story.observations.find(observation => observation.photo === photo);
      return <button type="button" className="evidence-photo" key={photo} data-photo={photo}
        aria-label={`Inspect photo ${photo}${detail ? " · " + renderText(detail.detail, story.quiz) : ""}`}
        aria-haspopup="dialog" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          onOpen(photo);
        }}>
        <Portrait cropped={marker} file={photos[photo - 1]} />
        {!marker && <Maximize2 aria-hidden="true" size={18} />}
      </button>;
    })}
  </div>;
}

export function PhotoViewer({ file, story, photo, onDismiss }: {
  file: File;
  story: Story;
  photo: number;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  return <dialog ref={dialog} className="photo-viewer" aria-labelledby="photo-heading"
    aria-describedby="photo-details" onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onDismiss();
    }}>
    <header>
      <h2 id="photo-heading">Photo {photo}</h2>
      <button type="button" className="circle" aria-label="Close photo" onClick={onDismiss}><X /></button>
    </header>
    <Portrait file={file} />
    <ul id="photo-details">
      {story.observations.filter(item => item.photo === photo)
        .map(item => <li key={item.detail}>{renderText(item.detail, story.quiz)}</li>)}
    </ul>
  </dialog>;
}
