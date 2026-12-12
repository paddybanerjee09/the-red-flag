---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

The editable profile leads to three date scenarios.

## Decision

Generate an independent seed once per questionnaire. Build the assessment from choices and seed, then prepend any photo cards. Use the Wrapped text endpoint for a personalized closing line with a local fallback. Keep edition labels in summaries and exports. Export one poster at a time without photos or names.

## Consequences

Use manual playback with visible progress, keyboard arrows, swipe and buttons. Provide a static summary, replay, PNG preview and export for square, portrait and story formats. Honor reduced motion.

## Affected files

app/Wrapped.tsx, lib/story.ts and tests/story.test.ts
