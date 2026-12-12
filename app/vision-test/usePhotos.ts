import { useEffect, useRef, useState } from "react";
import { VisionClient } from "../../lib/vision/client";
import { MAX_PHOTOS, type Analysis } from "../../lib/vision/types";

export type Photo = { id: number; file: File; url: string; result?: Analysis; error?: string };

export function usePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [active, setActive] = useState<number>();
  const [notice, setNotice] = useState("");
  const sequence = useRef(0);
  const [urls] = useState(() => new Set<string>());
  const [client] = useState(() => new VisionClient((id, outcome) => {
    setPhotos(previous => previous.map(p => p.id === id ? { ...p, ...outcome } : p));
  }));

  useEffect(() => () => {
    client.dispose();
    urls.forEach(url => URL.revokeObjectURL(url));
    urls.clear();
  }, [client, urls]);

  function release(photo: Photo) {
    client.remove(photo.id);
    URL.revokeObjectURL(photo.url);
    urls.delete(photo.url);
  }

  function add(files: File[], replace?: Photo) {
    const limit = replace ? 1 : MAX_PHOTOS - photos.length;
    setNotice(files.length > limit ? "Five photos fit in one set. Remove or replace one to try another." : "");
    const incoming = files.slice(0, limit).map(file => {
      const url = URL.createObjectURL(file);
      urls.add(url);
      return { id: ++sequence.current, file, url };
    });
    if (!incoming.length) return;
    if (replace) release(replace);
    setPhotos(previous => replace
      ? previous.map(p => p.id === replace.id ? incoming[0] : p)
      : [...previous, ...incoming]);
    setActive(incoming[0].id);
    incoming.forEach(photo => client.analyze(photo.id, photo.file));
  }

  function remove(photo?: Photo) {
    const next = photo ? photos.filter(p => p.id !== photo.id) : [];
    (photo ? [photo] : photos).forEach(release);
    if (!next.length) client.dispose();
    setPhotos(next);
    setActive(next[0]?.id);
    setNotice("");
  }

  return { photos, current: photos.find(p => p.id === active), setActive, notice, add, remove };
}
