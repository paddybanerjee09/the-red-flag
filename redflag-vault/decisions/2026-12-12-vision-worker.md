---
id: vision-worker
date: 2026-12-12
status: accepted
tags: [architecture, mediapipe, privacy, development]
decision_key: vision-execution
---

# Run the vision lab in a dedicated worker

## Context

Image detection is synchronous. Two Tasks Vision instances share a loader and receive sensitive inputs. The development inspector needs actual model output without affecting onboarding.

## Decision

- The server page returns a 404 outside development. Only the worker imports the MediaPipe runtime. It loads the local classic WASM loader and creates Face Landmarker then Pose Landmarker Full in IMAGE mode. The order avoids racing the shared module factory.
- One worker owns both tasks until the session is cleared, unmounted or fails. It accepts one file at a time, closes decoded bitmaps and pose results after every run, and shares topology once. Termination releases the worker's WASM heaps, model handles and graphics contexts together.
- Permit same-origin GETs only in the worker, blocking Tasks Vision usage reporting and redirects. The page creates local blob URLs and revokes them on removal, replacement, clear or unmount. Never log, store or send photos, filenames or raw outputs to a service.
- Cap the input set at five independently of the two detections per model per photo. Remove queued jobs immediately. Ignore superseded replies by monotonically increasing ID and worker identity. A fatal startup failure clears the queue with an actionable error. Retry starts a fresh worker.
- Preserve decoded dimensions and orientation. Limit the longer inference edge to 2048 pixels for large textures. Use normalized coordinates to project back onto the original. Time each detector separately. Per-photo total includes decode, any first model setup and measurement work, excluding queue and rendering time.

## Consequences

Modern worker, ImageBitmap, OffscreenCanvas and WebGL support are required. Failed files remain replaceable. Browser-only outputs feed [measurement conventions](../features/photo-analysis/MEASUREMENTS.md). They are independent of any future scoring or report generation.

## Affected files

[Client](../../lib/vision/client.ts), [worker](../../lib/vision/vision.worker.ts), [initialization](../../lib/vision/initialize.ts) and [playground](../../app/vision-test/page.tsx).
