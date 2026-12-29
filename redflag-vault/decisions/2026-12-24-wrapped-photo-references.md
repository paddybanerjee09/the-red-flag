---
id: wrapped-photo-references
date: 2026-12-29
status: accepted
decision_key: wrapped-photo-references
tags: [feature, playback, reports, testing]
---

# Photo references in Wrapped

## Context

D90 and D92–D98 established the link from a reveal to the source image and the ability to inspect it without losing playback position. The [reviewed story](2026-12-29-reviewed-stories.md) puts the image directly beside the cited detail.

## Decision

- Keep one ordered observation per submitted image. Each generated line references one or two distinct photo positions in that same batch. Reject missing, duplicate or out-of-range citations. The editor may replace words only.
- Introduce the cited photos at the reveal. Show both frames together for a comparison. Never borrow a different image when a source is unavailable. Keep submitted photos out of decorative layers, the intro and the final poster.
- Opening an image pauses the reveal. Contain the full frame in the local viewer and restore the initiating control on close. Preserve the reviewed selection for any required crop.
- Sharing starts with photos excluded. Only offer a cited image where appropriate to the revealed result. A preview or export must respect the separate name and photo choices.

## Consequences

No new service request follows inspection, replay or sharing. The checks establish an in-range source mapping. Reading the line against the actual frame is still required to assess accuracy.

## Affected files

[Reply schema](../../lib/photo/reply.ts), [editor](../../lib/photo/editor.ts), [player](../../app/wrapped.tsx), [viewer](../../app/PhotoViewer.tsx), [sharing](../../app/endscreen.tsx) and [browser checks](../../tests/wrapped.browser.mjs).
