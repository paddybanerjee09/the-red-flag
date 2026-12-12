"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, SwitchCamera, X } from "lucide-react";
import s from "./Camera.module.css";

type Props = { disabled?: boolean; onPhoto: (file: File) => void };

export function CameraButton({ disabled, onPhoto }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={s.open} type="button" disabled={disabled} onClick={() => setOpen(true)}>
        <Camera size={18} /> Take a photo
      </button>
      {open && <CameraDialog close={() => setOpen(false)} onPhoto={onPhoto} />}
    </>
  );
}

function CameraDialog({ close, onPhoto }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [front, setFront] = useState(true);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const hide = () => { if (document.hidden) element.close(); };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      element.close();
    };
  }, []);

  return (
    <dialog ref={dialog} className={s.dialog} aria-label="Take photo"
      onClose={event => { if (!event.currentTarget.open) close(); }}>
      <div className={s.bar}>
        <strong>Camera</strong>
        <button type="button" onClick={close}><X size={18} /> Cancel</button>
      </div>
      <Preview key={String(front)} front={front} flip={() => setFront(!front)}
        onPhoto={file => { close(); onPhoto(file); }} />
    </dialog>
  );
}

function Preview({ front, flip, onPhoto }: Props & { front: boolean; flip: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = video.current!;
    let active = true;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: front ? "user" : "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (!active) return stop();
        element.srcObject = stream;
        await element.play();
      } catch {
        stop();
        if (active) setError("Camera unavailable. Check camera permission and use HTTPS or localhost, or cancel and choose a file.");
      }
    }
    queueMicrotask(() => { if (active) void start(); });
    return () => {
      active = false;
      element.srcObject = null;
      stop();
    };
  }, [front]);

  function capture() {
    const source = video.current!;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2560 / Math.max(source.videoWidth, source.videoHeight));
    canvas.width = Math.round(source.videoWidth * scale);
    canvas.height = Math.round(source.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context || source.readyState < 2) return setError("No frame available. Reopen the camera to try again.");
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    setSaving(true);
    canvas.toBlob(blob => {
      if (video.current !== source || !source.closest("dialog")?.open) return;
      if (blob) onPhoto(new File([blob], "camera.jpg", { type: blob.type }));
      else setError("Couldn’t save this frame. Reopen the camera to try again.");
    }, "image/jpeg", 0.95);
  }

  return (
    <>
      <video ref={video} muted playsInline hidden={!!error} onPlaying={() => setReady(true)} />
      {error ? <p role="alert">{error}</p> : <>
        {!ready && <p role="status">Waiting for camera access…</p>}
        <div className={s.bar}>
          <button type="button" disabled={!ready || saving} onClick={flip}><SwitchCamera size={18} /> Flip</button>
          <button className={s.capture} type="button" disabled={!ready || saving} onClick={capture}>Capture</button>
        </div>
      </>}
    </>
  );
}
