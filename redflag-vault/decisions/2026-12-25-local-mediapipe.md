---
id: local-mediapipe
date: 2026-12-25
status: accepted
decision_key: wrapped-local-mediapipe
tags: [architecture, mediapipe, privacy, testing]
---

# On-device face and pose review

## Context

D172–D180 extend the [photo selection flow](2026-12-24-photo-selection.md) to real still images on loopback. The upload route and live generation stay closed. The separate Wrapped browser tests continue to use synthetic workers and simulated services.

## Decision

- Limit real review to `localhost`, `127.0.0.1` and `[::1]`. Require the subject age, uploader declaration, photo permission and explicit **Check photos on this device** action. Other hosts offer previews only.
- Accept one to five still JPEG, PNG or WebP files from the picker, drop target or camera. Check container type, animation flags and dimensions before creating preview URLs. Require successful decoding. Allow [12 MiB per original](2026-12-25-personal-luna.md), 16 million pixels and 8,192 pixels per side.
- Use the bundled face and full pose tasks and local WASM. Start two isolated workers together only after permission and the explicit action. Reuse them within one batch. Send each photo to pose only after a usable face is found. Terminate workers at completion or cancellation and discard a failed or stalled worker. Allow five seconds for a face check and two seconds for optional pose. Face failure offers recovery. Missing or uncertain posture never blocks a usable face.
- Respect orientation, composite transparency on white and scale the longer side to at most 2,048 pixels. Set detection and presence thresholds to 0.70 in both tasks. The face task returns landmarks without separate detection and presence scores. Require at least 96 pixels of visible face width and in-frame eye, nose and mouth landmarks. Permit a cropped outline. Ask for seven detections to flag overflow and show at most six choices.
- Keep the strongest supported expression at or above 0.70. Smile and pressed lips require both sides. Distinguish one closed eye from two. Also support raised brows and parted lips. Omit weak, conflicting or tied cues.
- Require a unique nose-to-face match in both directions. Require visible relevant joints at 0.70 and check their presence when available. Prefer crossed forearms intersecting inside the projected torso, then a wrist above its shoulder, then shoulder tilt of at least 10 degrees measured in image pixels. Retain at most one pose cue.
- Keep meshes, blendshape scores, skeletons and nose coordinates inside the workers. Use only temporary face regions and compact review results in the page. Restrict worker fetches to same-origin model and runtime assets. Do not save photos or submit results.
- Keep the full-frame rings, numbered controls and per-photo recovery. Show supported cues beside the selected number. Use “Photos stay in this browser.” on the local picker and “Face and pose checks run on this device. Photos stay in this tab.” by the permission control. End with “Photo review complete. Report generation is unavailable.”

## Consequences

The warm pose loader reduces time lost to initialization at the cost of running two runtimes together. Geometry cannot verify identity, age, permission, obstruction or physical depth. A rotated camera can produce a shoulder tilt. These cues describe visible staging only.

Use the approved public sample outside Git and generated fixtures for [local checks](../workflows/LOCAL_SETUP.md). See [verification evidence](../runs/ACCEPTANCE.md). Device performance, accuracy across images and any server-side screening still need separate evaluation.

## Affected files

`app/PhotoStep.tsx`, `app/PhotoReview.tsx`, `app/portrait.tsx`, `app/photoRequests.ts`, `app/page.tsx`, `lib/vision/`, `tests/`, `package.json`, the specification and project notes.
