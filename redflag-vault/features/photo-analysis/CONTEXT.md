---
id: photo
date: 2026-12-12
status: active
tags: [feature, mediapipe, privacy]
---

# Local photo preview and inference

## Context

An uploaded photo is analyzed on the device.

## Decision

Use Face Landmarker and Pose Landmarker in the browser. The lab measures image geometry only. Keep any future scoring, jokes and reports separate.

Reference a point by model, zero-based detection within this photo and landmark index. The origin is the top left. Convert both normalized axes to original pixel units before calculating 2D distances, angles or ratios. Never mix face depth, normalized pose depth or pose world coordinates. Missing and undefined measurements are null.

## Consequences

Cover unsupported photos, missing landmarks, and stale runs. Dispose image references and raw outputs when replaced or cleared.

## Affected files

app/ and [system boundary](../../architecture/SYSTEM.md)
