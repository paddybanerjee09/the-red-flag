---
id: local-mediapipe
date: 2026-12-29
status: accepted
decision_key: wrapped-local-mediapipe
tags: [architecture, mediapipe, privacy, testing]
---

# On-device face and person review

## Context

D172–D180 extend the [photo selection flow](2026-12-24-photo-selection.md) to real still images on loopback. The ordinary Next route stays closed. The [private launcher](2026-12-25-repeat-luna.md) shares these local checks. The separate Wrapped browser tests continue to use synthetic workers and simulated services.

## Decision

- Limit real review to `localhost`, `127.0.0.1` and `[::1]`. Require the subject age, uploader declaration, photo permission and explicit **Check photos on this device** action. Other hosts offer previews only.
- Review one to five [consumer stills](2026-12-26-consumer-stills.md) from the picker, drop target or camera. Validate the container, animation flags, decoding and dimensions. Use only the reviewed still for subsequent processing.
- Reuse one isolated worker for sequential checks in a batch. Bundle Face Landmarker, EfficientDet-Lite0 and WASM. Restrict worker fetches to same-origin model and runtime assets. End the worker at completion or cancellation. Discard a failed or stalled worker. Allow five seconds per check.
- Respect orientation, composite transparency on white and scale the analysis image to at most 2,048 pixels along its long side. Keep raw landmarks in the worker. Use Face detection and presence thresholds of 0.70, and 0.50 for person detection. Send temporary suggestions, person boxes, framing and brightness to the page. No posture or expression extraction.
- Follow the [group and manual rules](2026-12-25-person-check.md). Give a numbered suggestion for each of up to six faces. If none or seven or more are detected, require a deliberate point. Reject uniform frames. Offer Retry after a technical failure.
- Keep marks on the upright image in the grid and enlargement dialog. Never upload files as part of this check. The ordinary loopback flow ends with “Photo review complete. Report generation is unavailable.”

## Consequences

Detection cannot verify identity, age, permission or the intended subject. A user may need to correct a missed person or an inaccurate suggestion.

Use the approved public sample outside Git and generated fixtures for [local checks](../workflows/LOCAL_SETUP.md). See [verification evidence](../runs/ACCEPTANCE.md). Device performance, accuracy across images and any server-side screening still need separate evaluation.

## Affected files

`app/PhotoStep.tsx`, `app/PhotoReview.tsx`, `app/portrait.tsx`, `app/photoRequests.ts`, `app/page.tsx`, `lib/vision/`, `tests/`, `package.json`, the specification and project notes.
