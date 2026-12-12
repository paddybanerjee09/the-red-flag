---
id: photo
date: 2026-12-12
status: active
tags: [feature, uploads, privacy]
---

# Photo edition and upload validation

## Context

Review visible details from one to five uploaded photos before confirming the profile. The assessment requires a completed photo review. Cancelling a replacement keeps the prior result.

## Decision

Choose files or take photos with a video-only camera preview on localhost or HTTPS. Stop the stream on capture, cancellation, camera switch or when the tab is hidden. Captures enter the same five-photo selection as local JPEGs. Each addition clears permission to submit.

Only uploader-selected files can produce observations. The browser sends one image per request. The server rejects JSON, URLs and image IDs.

File selection and local previews are always available. A server `GEMINI_API_KEY` enables analysis. On every selection change, reset permission to send the photos to Google Gemini. The server rejects missing or obsolete consent, mismatched JPEG/PNG/WebP, animation and corrupt or oversized files. Limit each input to 8 MiB, 16 million decoded pixels and 8192 pixels per side.

A short-lived process decodes the full frame, normalizes orientation, flattens transparency and strips metadata. Each valid PNG goes directly to vision without a local content check. A refusal or invalid response ends the run without retrying.

## Consequences

Use synthetic fixtures only. The separate process needs deployment-level resource isolation. Configure request size limits at ingress and shared rate limiting for multiple instances.

No application photo logs. Per-process counters reset each minute and limit sessions to 12 attempts, the instance to 60 attempts and active work to three. Do not expose request bodies in host logs, analytics or error reports. Provider retention depends on account settings.

## Affected files

app/api/photo/, lib/photo/, tests/normalize.test.ts and tests/service.test.ts
