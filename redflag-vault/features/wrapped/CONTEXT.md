---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

A run can be replayed as a short portrait story.

The first end-card set is a placeholder built from team ideas. The profile's Play button opens eight cards: intro, Cheater Score, go-to excuse, odds of getting caught, cheater type, cheating on vacation, cheating with, and a summary poster. `app/story.ts` holds the content pools.

## Decision

Keep playback in a client component with progress, keyboard and touch controls, and a satire headline on every slide.

## Consequences

Pause and resume consistently, restore focus on close, and cut instantly under reduced motion.

- One random seed per run picks every result, so Replay and profile edits keep the same story. The photos and answers never feed results. Gender only chooses Playboy, Playgirl or Player.
- "Cheating with" draws from a mixed pool of guy and girl archetypes because the app does not ask for a preference yet.
- Navigation is manual: arrows, Escape, edge tap zones and visible Previous and Next controls. No autoplay or share export.

## Affected files

app/wrapped.tsx, app/wrapped.css, app/story.ts, app/questionnaire.tsx and [UI guide](../../design/UI_GUIDE.md)
