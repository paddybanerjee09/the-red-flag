---
id: photo
date: 2026-12-12
status: active
tags: [feature, uploads, privacy]
---

# Photo edition and upload validation

## Context

Review visible details before confirming the profile. The assessment also works without a photo.

## Decision

Only the reviewed WebPs in public/assets/demos/ may be selected by ID. Re-review the whole image and update the digest and reviewed observations together if a file changes. With a key, the server sends that exact WebP. Without one, show labeled, authored observations.

File selection and local previews are always available. A server `GEMINI_API_KEY` enables analysis. On every selection change, reset permission to send the photos to Google Gemini. The server rejects missing or obsolete consent, mismatched JPEG/PNG/WebP, animation and corrupt or oversized files. Limit each input to 8 MiB, 16 million decoded pixels and 8192 pixels per side.

A short-lived process decodes the full frame, normalizes orientation, flattens transparency and strips metadata. Each valid PNG goes directly to vision without a local content check. A refusal or invalid response ends the run without retrying.

## Consequences

Use synthetic fixtures only. The separate process needs deployment-level resource isolation. Configure request size limits at ingress and shared rate limiting for multiple instances.

No application photo logs. Per-process counters reset each minute and limit sessions to 12 attempts, the instance to 60 attempts and active work to three. Do not expose request bodies in host logs, analytics or error reports. Provider retention depends on account settings.

## Demo provenance

The built-in image generation tool produced both synthetic stills. They were visually reviewed and encoded as WebP without embedded metadata. The prompts were as follows.

- [Studio session](../../../public/assets/demos/studio.webp) — Square editorial photograph for a synthetic demo. A fictional fully clothed 38-year-old woman with short dark curls in a vivid scarlet track jacket zipped to the neck and chunky black sunglasses against a cobalt studio backdrop. Bold directional studio light, angular shadows, playful fashion photography, chest-up, sharp detail. No text or logos.
- [Sunday plans](../../../public/assets/demos/sunday.webp) — Square editorial photograph for a synthetic demo. A sleepy fluffy orange cat sprawled on top of a thick open book on a mint sofa beside a small vase of yellow daisies. Close crop, warm window light, visible pages with indistinct print, tactile detail. No people, titles, logos or overlays.

## Affected files

app/api/photo/, lib/photo/, tests/normalize.test.ts and tests/service.test.ts
