import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Download, Link2, LockKeyhole, Pencil, RotateCcw, Share2, X } from "lucide-react";
import { Wordmark } from "./artwork";
import { Portrait } from "./portrait";
import { drawShareCard, formats, resultRows, type Format } from "./sharecard";
import { premium, type Story } from "./story";

type Props = {
  story: Story;
  name: string;
  self: boolean;
  profile: { age: string; gender: string; into: string; relationship: string; photos: File[] };
  soundButton: ReactNode;
  onReplay: () => void;
  onClose: () => void;
  onRestart: () => void;
};

type ShareProps = Pick<Props, "name" | "story"> & { photos: File[]; result?: string };

export function StoryShare({ onDismiss, ...props }: ShareProps & { onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    // Closing before React detaches the dialog restores focus to its opener.
    return () => modal.close();
  }, []);

  return (
    <dialog ref={dialog} className="story-composer" aria-labelledby="share-title"
      onCancel={event => { event.preventDefault(); onDismiss(); }}>
      <button type="button" className="circle close" aria-label="Close sharing" onClick={onDismiss}><X /></button>
      <ShareComposer {...props} />
    </dialog>
  );
}

// A standalone local review has no site URL to share or copy.
function fileReview() {
  return typeof window !== "undefined" && window.location.protocol === "file:";
}

function ShareComposer({ story, name, photos, result }: ShareProps) {
  const offline = fileReview();
  const [format, setFormat] = useState<Format>("story");
  const [showName, setShowName] = useState(true);
  const [showPhoto, setShowPhoto] = useState(false);
  const [card, setCard] = useState<{ blob: Blob; url: string }>();
  const [status, setStatus] = useState("");
  const photo = showPhoto ? photos[0] : undefined;
  const cardTitle = showName ? name + "’s Cheater Wrapped" : "Cheater Wrapped";
  const track = resultRows(story).find(item => item.id === result);
  const caption = track ? `${track.label} · ${track.value}`
    : result ? "We have a lot to unpack." : `Cheater Score ${story.score} out of 100. Getting caught ${story.caught}%.`;

  function redraw() {
    setCard(undefined);
    setStatus("");
  }

  // Redraw the preview whenever the card options change; the preview is exactly what gets shared.
  useEffect(() => {
    let live = true;
    let url = "";
    drawShareCard({ story, title: cardTitle, format, photo, result, site: window.location.host || "The Red Flag" })
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setCard({ blob, url });
      })
      .catch(() => live && setStatus("The card couldn’t be drawn. Try another size."));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [story, cardTitle, format, photo, result]);

  const fileName = `cheater-wrapped-${format}.png`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setStatus("Link copied.");
    } catch {
      setStatus("Couldn’t copy. The link is " + window.location.origin);
    }
  }

  function save() {
    if (!card) return;
    const link = document.createElement("a");
    link.href = card.url;
    link.download = fileName;
    link.click();
    setStatus("Card saved.");
  }

  async function share() {
    if (!card) return;
    const file = new File([card.blob], fileName, { type: "image/png" });
    const link = { title: "Cheater Wrapped", url: window.location.origin };
    const image = { ...link, files: [file] };
    try {
      if (!navigator.share) return await copyLink();
      await navigator.share(navigator.canShare?.(image) ? image : link);
      setStatus("Shared.");
    } catch (error) {
      if ((error as Error).name !== "AbortError") await copyLink();
    }
  }

  return (
    <section className="share" aria-labelledby="share-title">
      <h2 id="share-title">Share the card</h2>
      <div className="preview" data-format={format}>
        {card ? (
          // A local blob URL, outside Next's image optimizer.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.url} alt={`Share card preview: ${cardTitle}, ${caption}`} />
        ) : <span>{status ? "Preview unavailable" : "Drawing…"}</span>}
      </div>
      <fieldset className="formats">
        <legend>Size</legend>
        {(Object.keys(formats) as Format[]).map((key) => (
          <label key={key}>
            <input type="radio" name="format" value={key} checked={format === key} onChange={() => { redraw(); setFormat(key); }} />
            <span>{formats[key].label}</span><small>{formats[key].ratio}</small>
          </label>
        ))}
      </fieldset>
      <div>
        <div className="toggles">
          <label><input type="checkbox" checked={showName} onChange={(event) => { redraw(); setShowName(event.target.checked); }} /> Show name</label>
          <label><input type="checkbox" checked={showPhoto} disabled={!photos.length}
            onChange={(event) => { redraw(); setShowPhoto(event.target.checked); }} /> Show photo</label>
        </div>
        <p className="share-warning" id="share-warning">Check the name and photo preview before sharing. Recipients can keep copies.</p>
      </div>
      <div className="share-actions" data-local-file={offline || undefined}>
        {!offline && <button type="button" className="pill" disabled={!card} aria-describedby="share-warning" onClick={share}><Share2 size={18} /> Share</button>}
        <button type="button" className="pill ghost" disabled={!card} aria-describedby="share-warning" onClick={save}><Download size={18} /> Save image</button>
        {!offline && <button type="button" className="pill ghost" onClick={copyLink}><Link2 size={18} /> Copy link</button>}
      </div>
      <p className="share-note" role="status">{status || (offline ? "Save the image to this device." : "The image is created in this tab. Links open the website.")}</p>
    </section>
  );
}

export default function EndScreen({ story, name, self, profile, soundButton, onReplay, onClose, onRestart }: Props) {
  const [locked, setLocked] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const possessive = self ? "Your" : name + "’s";
  const results = resultRows(story);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <main className="endscreen">
      <header className="topbar bounds">
        <Wordmark />
        <div className="tools">
          {soundButton}
          <button type="button" className="circle" aria-label={fileReview() ? "Back to examples" : "Back to profile"} title={fileReview() ? "Back to examples" : "Back to profile"} onClick={onClose}><X /></button>
        </div>
      </header>
      <div className="end-grid bounds">
        <section className="end-head" aria-labelledby="end-title">
          <p className="end-kicker">Cheater Wrapped · complete</p>
          <h1 id="end-title" ref={heading} tabIndex={-1}><em>{possessive}</em> results</h1>
          <div className="end-photos" aria-label="Submitted photos" role="group">
            {profile.photos.map((file, index) => (
              <div key={index}>
                <Portrait cropped file={file} />
                <span aria-hidden="true">0{index + 1}</span>
              </div>
            ))}
          </div>
          <div className="end-stats">
            <div className="stat-score"><span>Cheater Score</span><strong>{story.score}<small>/100</small></strong></div>
            <div className="stat-caught"><span>Getting caught</span><strong>{story.caught}<small>%</small></strong></div>
          </div>
        </section>

        <ShareComposer name={name} photos={profile.photos} story={story} />

        <section className="end-details" aria-labelledby="details-title">
          <h2 id="details-title">Everything</h2>
          <ol className="tracklist">
            {results.map((item, index) => (
              <li key={item.id} data-result={item.id}>
                <span className="track-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <span className="track-label">{item.label}</span>
                  <strong>{item.value}</strong>
                  <p>{item.line}</p>
                </div>
              </li>
            ))}
          </ol>

          <h2>Premium</h2>
          <ul className="end-locked">
            {premium.map((item) => (
              <li key={item.id}>
                <LockKeyhole aria-hidden="true" />
                <strong>{item.title}</strong>
                <span className="blurred" aria-hidden="true"><i /><i /><i /></span>
                <span className="visually-hidden">Locked</span>
              </li>
            ))}
          </ul>
          <button type="button" className="pill ghost unlock" onClick={() => setLocked("Premium is coming soon.")}>
            <LockKeyhole size={18} /> Unlock with Premium
          </button>
          <p className="share-note" role="status">{locked}</p>

          <h2>Profile</h2>
          <dl className="end-profile">
            <div><dt>Name</dt><dd>{name}</dd></div>
            <div><dt>Age</dt><dd>{Number(profile.age)}</dd></div>
            <div><dt>Gender</dt><dd>{profile.gender}</dd></div>
            <div><dt>Into</dt><dd>{profile.into}</dd></div>
            <div><dt>Relationship</dt><dd>{self ? "You" : profile.relationship}</dd></div>
            <div className="wide"><dt>Photos</dt><dd className="thumbnails">
              {profile.photos.map((file, index) => <Portrait cropped key={index} file={file} />)}
            </dd></div>
          </dl>

          <div className="end-actions">
            <button type="button" className="pill" onClick={onReplay}><RotateCcw size={18} /> Replay</button>
            {!fileReview() && <button type="button" className="pill ghost" onClick={onClose}><Pencil size={18} /> Edit profile</button>}
            <button type="button" className="link" onClick={onRestart}>{fileReview() ? "Back to examples" : "Start over"}</button>
          </div>
        </section>
      </div>
    </main>
  );
}
