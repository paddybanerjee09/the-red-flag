---
id: consumer-stills
date: 2026-12-29
status: accepted
decision_key: wrapped-consumer-stills
tags: [photos, local, reports, validation]
---

# Consumer photos and private report generation

## Context

An ordinary large camera file exceeded the 12 MiB intake limit. Dark scenes, profiles and group photos can also leave the intended person outside every suggestion. A separate issue could withhold a completed Luna response when its description, citations and role metadata disagreed. No prior private response was retained to establish its exact failure.

## Decision

Accept a broader range of identifiable subjects. Keep the [private launcher](2026-12-25-repeat-luna.md), permission review, charge limits and disabled public route. The following implementation choices update the camera intake in [photo preparation](2026-12-25-photo-preparation.md), the local evidence requirement in [D287](2026-12-25-person-check.md) and the provider format for this launcher.

### Before selection

- Limit each source to 64 MiB, 72 million pixels and 16,384 pixels on either side. Validate still containers before native decode and check dimensions again after orientation. Handle JPG, PNG, WebP, common true-colour BMP, single-frame GIF, AVIF and HEIC/HEIF. Native browser support is required. Reject animations and unreadable files. No remote conversion.
- The picker accepts a JPEG followed by a bounded, indexed Samsung capture metadata trailer. Require the version 107 header, matching keys, lengths and offsets for capture or captured-app metadata, no gaps and a JPEG end marker at the boundary. Strip the block locally before decoding or review. Keep the original file intact. Reject unrecognized trailers and motion attachments. Ordinary still validation remains strict after selection.
- Retain JPG, PNG and WebP through 4 MP, 12 MiB and 8,192 pixels per side. Prepare other accepted sources serially on this device as upright PNGs with transparency, at most 2,048 pixels along the long edge and approximately 3 MP. Do not upscale or crop. Display the copy notice and dimensions. Leave the originals unchanged.
- Use the approved file for detection, review, upload, playback and export. The 4 MP threshold leaves room for five uncompressed RGB images in the existing combined PNG allowance. Do not resize after review. Keep the independent server byte limits and metadata stripping.
- Keep numbered Face suggestions and local person boxes. Require an explicit choice for groups and when no face is available. Accept a deliberate point anywhere on a decoded, non-uniform frame. A missing suggestion or failed model load can no longer veto that point. Uniform images need replacement. Technical failures still offer Retry. Keep the existing bounded manifest, position disclosure and permission reset.

### After selection

- Treat the mark as a location on the upright frame. Only group and manual selections include position percentages alongside the image for counting and writing. Never identify people across frames or assign a bystander’s possessions to the selected person. Use shared context when attribution is uncertain.
- The [reviewed writer](2026-12-29-reviewed-stories.md) records one visible observation per photo in order. Each line cites one or two distinct positions in this batch. The questionnaire and selected person guide perspective and pronouns. Both paths permit original titles. Only the high path includes anonymous partner candidates.
- Check writing, branch fields, references and the complete draft before the editor sees any text. Validate the applied replacements again, including dependent callbacks. Reject missing results, invalid positions, unsafe writing, refusals and incomplete replies. Keep provider diagnostics private. No automatic retries or stock prose.
- After success, keep the manual point or centre of the chosen face with that file in a browser-only weak map. Preserve it for any required crop or opt-in export. Keep the full source available to the viewer. Editing without a successful replacement leaves the prior report’s positions alone.

## Consequences

The uploader decides who is marked. A point alone cannot establish the presence, identity, age or permission of anyone. A non-uniform empty scene can be marked in error. Large originals lose some resolution before review. Native HEIC support varies by browser. Incorrect or unsafe writing can still prevent playback.

See [acceptance evidence](../runs/ACCEPTANCE.md) for the mixed-set tests and remaining limits.

## Affected files

[Crop positions](../../app/portraitFocus.ts), [player](../../app/wrapped.tsx), [summary](../../app/endscreen.tsx), [export](../../app/sharecard.ts), [picker](../../app/portrait.tsx), [still checks](../../lib/vision/still.ts), [additional formats](../../lib/vision/extra-stills.ts), [local review](../../lib/vision/review.ts), [worker](../../lib/vision/vision.worker.ts), [instructions](../../lib/photo/luna-prompt.ts), [compact contract](../../lib/photo/compact.ts), [generation](../../lib/photo/report.ts), [private SDK](../../lib/photo/personal-luna.ts), [response handling](../../lib/photo/service.ts) and [offline tests](../../tests/compact.test.ts).
