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

Use Face Landmarker and Pose Landmarker in the browser. Map usable outputs to coarse image cues and produce a deterministic photo gag.

## Consequences

Cover unsupported photos, missing landmarks, and stale runs. Dispose image references and raw outputs when replaced or cleared.

## Affected files

app/ and [system boundary](../../architecture/SYSTEM.md)
