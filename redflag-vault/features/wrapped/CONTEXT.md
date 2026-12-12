---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

The editable profile leads to three fictional choices.

## Decision

Generate an independent seed once per questionnaire. Build the fictional slides from choices and seed, then prepend any photo cards. Keep edition labels in summaries and exports. Export one poster at a time without photos or names.

## Consequences

Use manual playback with visible progress, keyboard arrows, swipe and buttons. Provide a static summary, replay, PNG preview and export for square, portrait and story formats. Honor reduced motion.

## Affected files

app/Wrapped.tsx, lib/story.ts and tests/story.test.ts
