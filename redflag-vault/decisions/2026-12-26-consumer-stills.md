---
id: consumer-stills
date: 2026-12-26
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
- Retain JPG, PNG and WebP through 4 MP, 12 MiB and 8,192 pixels per side. Prepare other accepted sources serially on this device as upright PNGs with transparency, at most 2,048 pixels along the long edge and approximately 3 MP. Do not upscale or crop. Display the copy notice and dimensions. Leave the originals unchanged.
- Use the approved file for detection, review, upload, playback and export. The 4 MP threshold leaves room for five uncompressed RGB images in the existing combined PNG allowance. Do not resize after review. Keep the independent server byte limits and metadata stripping.
- Keep numbered Face suggestions and local person boxes. Require an explicit choice for groups and when no face is available. Accept a deliberate point anywhere on a decoded, non-uniform frame. A missing suggestion or failed model load can no longer veto that point. Uniform images need replacement. Technical failures still offer Retry. Keep the existing bounded manifest, position disclosure and permission reset.

### After selection

- Treat each mark as a location in that upright frame. Keep position and image together through the count and generation. The writer must follow the selected person, ignore bystanders and use framing or lighting when attribution is uncertain. Never identify people across frames.
- Request one ordered observation per photo, with a framing or brightness choice and one optional visible feature or object. Keep the 0.80 confidence floor. Withhold a weak or inadmissible detail and use the selected context from the same image. Numeric citations refer only to the current batch.
- The private formatter derives display labels, catalog matches, role metadata and read clocks from the submitted facts and the writer's choices. It accepts surrounding spaces and paired display quotes, removes repeated photo numbers and joins output text parts from one final answer. It discards provider commentary. Use the [current writing brief](2026-12-25-luna-writing-prompt.md) with one report, candidate pools, three generated scores and original lines. No automatic retries or replacement writing.
- Run the existing version 2 validation after expansion and again in the browser. Reject missing results, invalid positions, unsafe writing, refusals and incomplete replies. Distinguish a refusal from an incomplete report after verified usage settlement. Keep raw provider diagnostics out of the browser and repository. The extended observation and arrangement schema remains available in the offline rehearsal.

### Live report corrections

- Treat Unicode line and paragraph separators in compact writing as word boundaries. Normalize extra spaces before the existing checks for content, length, duplicate text, names and supporting references. Continue rejecting control characters, formatting controls and broken surrogate pairs. A failed check still withholds the full report.
- Require neutral references to the subject and both candidates in the private writing instructions. Keep the existing candidate pronoun checks for both pools. Use titles from the matching catalog or distinct original titles. Request anonymous venues and ordinary sentence punctuation. In group photos, omit handheld devices and prefer a gesture that can be traced to the marked person. Exclude items held or worn by other people even from the observation list. Fall back to shared context when attribution is uncertain.
- On a successful report, keep the manual point or centre of the chosen face with that file in a browser-only weak map. Apply it to cover crops, decorative zoom, the puzzle piece, summary, replay and opt-in share image. Keep the full source image unchanged for review and citations. Editing without a successful replacement leaves the prior report's positions alone. A file without a selection keeps the original crop defaults.

## Consequences

The uploader decides who is marked. A point alone cannot establish the presence, identity, age or permission of anyone. A non-uniform empty scene can be marked in error. Large originals lose some resolution before review. Native HEIC support varies by browser. A smaller response contract reduces opportunities for disagreement, while incorrect or unsafe writing can still prevent playback.

See [acceptance evidence](../runs/ACCEPTANCE.md) for the mixed-set tests and remaining limits.

## Affected files

[Crop positions](../../app/portraitFocus.ts), [player](../../app/wrapped.tsx), [summary](../../app/endscreen.tsx), [export](../../app/sharecard.ts), [picker](../../app/portrait.tsx), [still checks](../../lib/vision/still.ts), [additional formats](../../lib/vision/extra-stills.ts), [local review](../../lib/vision/review.ts), [worker](../../lib/vision/vision.worker.ts), [instructions](../../lib/photo/luna-prompt.ts), [compact contract](../../lib/photo/compact.ts), [generation](../../lib/photo/report.ts), [private SDK](../../lib/photo/personal-luna.ts), [response handling](../../lib/photo/service.ts) and [offline tests](../../tests/compact.test.ts).
