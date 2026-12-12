---
id: photo
date: 2026-12-12
status: active
tags: [feature, safety, privacy]
---

# Photo edition and safety gates

## Context

After selecting an image, review its visible details before confirming the profile. The fictional story also works without a photo.

## Decision

Only the reviewed WebPs in public/assets/demos/ may be selected by ID. Re-review the whole image and update the digest and reviewed observations together if a file changes. With a key, the server sends that exact WebP. Without one, show labeled, authored observations.

The disabled personal path requires a server flag, key and trusted adapter. It rejects absent consent, mismatched JPEG/PNG/WebP, animation and corrupt or oversized files. Limit input to 8 MiB, 16 million decoded pixels and 8192 pixels per side. A short-lived process decodes the complete frame, normalizes orientation, flattens transparency and strips metadata. The provider inspects a copy of that PNG. Only unchanged bytes and all required allow verdicts may proceed. Exceptions, missing categories and timeouts fail closed.

## Consequences

Before release, install and evaluate local nudity, sexual-content and graphic-harm screening plus licensed specialist child-safety controls. Define age uncertainty and permission review, abuse reporting, incident escalation, retention and approved preservation procedures with qualified owners. Never review or circulate suspected abuse material informally. Use synthetic fixtures only. The separate process needs deployment-level resource isolation. Configure request size limits at ingress and shared rate limiting for multiple instances.

No application photo or classifier logs. Per-process counters reset each minute and limit sessions to 12 attempts, the instance to 60 attempts and active work to three. Do not expose request bodies in host logs, analytics or error reports. Provider retention depends on account settings. [Official safety guidance](https://developers.openai.com/api/docs/guides/csam-guidance) covers release planning.

## Demo provenance

The built-in image generation tool produced both synthetic stills. They were visually reviewed and encoded as WebP without embedded metadata. The prompts were as follows.

- [Studio session](../../../public/assets/demos/studio.webp) — Square editorial photograph for a synthetic demo. A fictional fully clothed 38-year-old woman with short dark curls in a vivid scarlet track jacket zipped to the neck and chunky black sunglasses against a cobalt studio backdrop. Bold directional studio light, angular shadows, playful fashion photography, chest-up, sharp detail. No text or logos.
- [Sunday plans](../../../public/assets/demos/sunday.webp) — Square editorial photograph for a synthetic demo. A sleepy fluffy orange cat sprawled on top of a thick open book on a mint sofa beside a small vase of yellow daisies. Close crop, warm window light, visible pages with indistinct print, tactile detail. No people, titles, logos or overlays.

## Affected files

app/api/photo/, lib/photo/, tests/safety.test.ts and tests/service.test.ts
