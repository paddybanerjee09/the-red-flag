import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, Link2, LockKeyhole, Pencil, RotateCcw, Share2, X } from "lucide-react";
import { Wordmark } from "./artwork";
import { Portrait } from "./portrait";
import { drawShareCard, formats, type Format } from "./sharecard";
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

export default function EndScreen({ story, name, self, profile, soundButton, onReplay, onClose, onRestart }: Props) {
  const [format, setFormat] = useState<Format>("story");
  const [showName, setShowName] = useState(true);
  const [showPhoto, setShowPhoto] = useState(false);
  const [card, setCard] = useState<{ blob: Blob; url: string }>();
  const [status, setStatus] = useState("");
  const [locked, setLocked] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const possessive = self ? "Your" : name + "’s";
  const photo = showPhoto ? profile.photos[0] : undefined;
  const cardTitle = showName ? (self ? "My" : name + "’s") + " Cheater Wrapped" : "Cheater Wrapped";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  // Redraw the preview whenever the card options change; the preview is exactly what gets shared.
  useEffect(() => {
    let live = true;
    let url = "";
    drawShareCard({ story, title: cardTitle, format, photo, site: window.location.host })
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
  }, [story, cardTitle, format, photo]);

  const fileName = `cheater-wrapped-${format}.png`;
  const shareText = (showName ? (self ? "My" : name + "’s") + " " : "") + `Cheater Score: ${story.score}/100. Don’t get your hopes up.`;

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
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Cheater Wrapped", text: shareText });
      } else if (navigator.share) {
        await navigator.share({ title: "Cheater Wrapped", text: shareText, url: window.location.origin });
      } else {
        await copyLink();
        return;
      }
      setStatus("Shared.");
    } catch (error) {
      if ((error as Error).name !== "AbortError") setStatus("Sharing didn’t work here. Save the card instead.");
    }
  }

  const results = [
    { id: "score", label: "Cheater Score", value: `${story.score}/100`, line: story.scoreLine },
    { id: "caught", label: "Odds of getting caught", value: `${story.caught}%`, line: story.caughtLine },
    { id: "type", label: "Cheater type", value: story.type.title, line: story.type.line },
    { id: "excuse", label: "Go-to excuse", value: "“" + story.excuse + "”", line: "Read 2:14 a.m." },
    {
      id: "lavender", label: "Lavender relationship probability",
      value: `${story.lavender}%`, line: story.lavenderLine,
    },
    {
      id: "spot", label: "Cheat where",
      value: story.spot.place,
      line: `${story.spot.time.replace(/\.$/, "")}. Alibi: ${story.spot.alibi}. ${story.spot.line}`,
    },
    { id: "partner", label: "Cheating with", value: story.partner.title, line: story.partner.line },
  ];

  return (
    <main className="endscreen">
      <header className="topbar bounds">
        <Wordmark />
        <div className="tools">
          {soundButton}
          <button type="button" className="circle" aria-label="Back to profile" title="Back to profile" onClick={onClose}><X /></button>
        </div>
      </header>
      <div className="end-grid bounds">
        <section className="end-head" aria-labelledby="end-title">
          <p className="end-kicker">Cheater Wrapped · complete</p>
          <h1 id="end-title" ref={heading} tabIndex={-1}><em>{possessive}</em> results</h1>
          <div className="end-stats">
            <div className="stat-score"><span>Cheater Score</span><strong>{story.score}<small>/100</small></strong></div>
            <div className="stat-caught"><span>Getting caught</span><strong>{story.caught}<small>%</small></strong></div>
          </div>
        </section>

        <section className="share" aria-labelledby="share-title">
          <h2 id="share-title">Share the card</h2>
          <div className="preview" data-format={format}>
            {card ? (
              // A local blob URL, outside Next's image optimizer.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={card.url} alt={`Share card preview: ${cardTitle}, Cheater Score ${story.score} out of 100.`} />
            ) : <span>Drawing…</span>}
          </div>
          <fieldset className="formats">
            <legend>Size</legend>
            {(Object.keys(formats) as Format[]).map((key) => (
              <label key={key}>
                <input type="radio" name="format" value={key} checked={format === key} onChange={() => { setCard(undefined); setFormat(key); }} />
                <span>{formats[key].label}</span><small>{formats[key].ratio}</small>
              </label>
            ))}
          </fieldset>
          <div className="toggles">
            <label><input type="checkbox" checked={showName} onChange={(event) => { setCard(undefined); setShowName(event.target.checked); }} /> Show name</label>
            <label><input type="checkbox" checked={showPhoto} disabled={!profile.photos.length}
              onChange={(event) => { setCard(undefined); setShowPhoto(event.target.checked); }} /> Show photo</label>
          </div>
          <div className="share-actions">
            <button type="button" className="pill" disabled={!card} onClick={share}><Share2 size={18} /> Share</button>
            <button type="button" className="pill ghost" disabled={!card} onClick={save}><Download size={18} /> Save image</button>
            <button type="button" className="pill ghost" onClick={copyLink}><Link2 size={18} /> Copy link</button>
          </div>
          <p className="share-note" role="status">{status || "The card is made in this tab. The link goes to the site, not to your results."}</p>
        </section>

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
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.teaser}</p>
                </div>
                <span className="blurred" aria-hidden="true"><i /><i /></span>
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
              {profile.photos.map((file, index) => <Portrait key={index} file={file} />)}
            </dd></div>
          </dl>

          <div className="end-actions">
            <button type="button" className="pill" onClick={onReplay}><RotateCcw size={18} /> Replay</button>
            <button type="button" className="pill ghost" onClick={onClose}><Pencil size={18} /> Edit profile</button>
            <button type="button" className="link" onClick={onRestart}>Start over</button>
          </div>
        </section>
      </div>
    </main>
  );
}
