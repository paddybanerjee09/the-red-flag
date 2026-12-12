---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

The last successful photo analysis opens the first photo card directly.

## Decision

Require one to five complete Gemini results. Show photo cards and visible details in selection order. Preserve photo numbers on every poster. Replay and sharing reuse the current results. Export one poster at a time without photos or names. Keep profile edits available from the first slide and the summary.

## Consequences

Use manual playback with visible progress, keyboard arrows, swipe and buttons. Provide a static summary, replay, PNG preview and export for square, portrait and story formats. Honor reduced motion.

## Affected files

app/Wrapped.tsx, lib/story.ts and tests/story.test.ts
