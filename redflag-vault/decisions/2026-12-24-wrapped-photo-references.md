---
id: wrapped-photo-references
date: 2026-12-24
status: accepted
decision_key: wrapped-photo-references
tags: [feature, playback, reports, testing]
---

# Photo references in Wrapped

## Context

D90 and D92–D98 cover photo references in the [simulated report](2026-12-24-contextual-wrapped.md). The viewer should be able to inspect the particular image and detail behind a result without losing their place in Wrapped.

## Decision

| Decision | Owner choice | Implementation |
| --- | --- | --- |
| D90, D92 | Use both the specific detail and a visible photo number. | After reveal, show a tappable “Photo N” label by the referenced title or description. Numbers follow the final submitted order. |
| D93 | Pause Wrapped and show the photo with its relevant details. | Open the local file in a modal, contained at its original aspect ratio. Close or Escape returns focus to the label on the same revealed card. |
| D94, D96 | Group identical sets. Keep both complete sets when they differ. | Match sets by photo number regardless of order. On a match, show one row with the title and combine distinct details for each photo. On partial overlap, each row opens only its own details. |
| D95 | Allow up to five checked details per field. | Validate each source against the same ordered photo batch at both boundaries. Stop on malformed, duplicate, excess or mismatched references. |
| D97 | Playback only for this slice. | Limit labels to the seven result cards. Omit them for generic or fallback text. Keep summary, end screen, share controls and PNGs unchanged. |
| D98 | Keep the reviewed layout. | Retain the outlined numbered buttons, full-frame photo and list of details. |

## Consequences

The initial D94 reply included a required `references` array, empty when nothing is cited. Each item contains exactly `field`, `photo` and `detail`. Targets are the three score lines, the excuse, and separate title and description fields for the type, location and partner. Accept only the photo’s checked observation labels or its framing and brightness labels. Never display provider-supplied free text as a source detail.

Playback uses the in-memory report and files. Opening a source makes no service request and does not enable sharing. The checks establish that the cited detail belongs to that photo’s summary. They cannot verify that the detector was right or the prose accurately reflects it. D99 moved role sources into [the individual roles](2026-12-24-custom-roles.md) so the unselected partner contributes no labels. [Version 2](2026-12-24-candidate-scenes.md) keeps only the three score lines in the shared array. Each candidate has its own reply and location sources. Grouping and playback remain the same.

## Affected files

`lib/photo/references.ts`, `lib/photo/report.ts`, `lib/photo/calibration.ts`, `app/story.ts`, `app/PhotoStep.tsx`, `app/PhotoViewer.tsx`, `app/wrapped.tsx`, `app/wrapped.css` and the service, story, reference and browser tests.
