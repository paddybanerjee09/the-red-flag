---
id: photo
date: 2026-12-12
status: active
tags: [feature, uploads, mediapipe, privacy]
---

# Photo edition and upload validation

## Context

The last question requires one to five still photos. Each needs a local frame summary and a signed list of observations for the [Wrapped report](../report-generation/CONTEXT.md).

## Decision

Choose files or take photos with a video-only camera preview on localhost or HTTPS. Stop the stream on capture, cancellation, camera switch or when the tab is hidden. Captures enter the same five-photo selection as local JPEGs. Each addition clears permission to submit.

Keep file selection and local previews available without a key. Reset consent on every selection change. Disclose photos, frame summaries and the quiz fields sent to Google Gemini. Start analysis only after permission and submission.

Run one dedicated worker per batch. Load the local MediaPipe Face Landmarker and Pose Landmarker Full sequentially. Process one image at a time, limiting the longer inference edge to 2048 pixels. Return only framing, brightness and separate counts of faces and poses from zero to two. Zero detections are valid. Keep landmark arrays inside the worker. Terminate it on completion, failure, cancellation or timeout.

Upload each still separately after local processing. Accept JPEG, PNG and WebP up to 8 MiB, 16 million decoded pixels and 8192 pixels per side. Reject animation, malformed files, mismatched formats, URLs and image IDs. A short-lived server process normalizes orientation, flattens transparency and strips metadata. The server sends each PNG to Gemini for visible details. Failures stop the run and allow a fresh selection or Back.

## Consequences

Use synthetic fixtures only. The separate process needs deployment-level resource isolation. Configure request size limits at ingress and shared rate limiting for multiple instances.

Photo and report requests share per-process limits of 12 attempts per session and 60 per instance each minute, with at most three active requests. Keep request bodies out of logs, analytics and error reports. In development, or with `PHOTO_DEBUG=1`, the server logs one line per failed photo or report: the provider's HTTP and error status and message, a timeout, or malformed output. It never logs photos, bodies, model output or the key. Production stays silent by default. Provider retention depends on account settings.

## Affected files

`app/PhotoStep.tsx`, `app/api/photo/`, `lib/vision/`, `lib/photo/`, `public/models/` and `public/wasm/`
