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

Both pickers request video only on Take photo. Use HTTPS or localhost. Front and rear facing are preferences subject to device availability. Encode one unmirrored JPEG locally through the same five-photo picker path. Stop tracks on capture, cancellation, page hiding or unmount. Only the lab runs inference.

The [development playground](../../../app/vision-test/page.tsx) accepts one to five still JPEG, PNG or WebP files. Keep outputs per photo. The [worker](../../decisions/2026-12-12-vision-worker.md) owns decode, detection and [measurement extraction](MEASUREMENTS.md). The viewer uses the same projection for the image, landmarks, measurement lines and pointer hits.

Show raw detections even when a validation check blocks derived values. Aggregate only finite observations. Clear the selection on photo changes and release references on removal, replacement or unmount.

## Affected files

app/vision-test/, lib/vision/, tests/ and [system boundary](../../architecture/SYSTEM.md)
