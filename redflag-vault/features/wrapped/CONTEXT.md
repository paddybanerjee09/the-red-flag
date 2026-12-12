---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

Photo submission opens the full-screen player once the [Gemini report](../report-generation/CONTEXT.md) is complete. The player receives one story, the profile and local files.

## Decision

Play ten cards in order. Start with the intro, then reveal Cheater Score, go-to excuse, getting caught, lavender relationship probability, cheater type, location and partner. Finish with the locked Premium categories and summary poster. **See everything & share** opens the end screen with all seven results, the profile and sharing controls.

Use visible progress, buttons, tap zones and keyboard controls. On a hidden result, the first forward action reveals the answer and the next advances. Previous preserves reveals. Replay hides them and reuses the same story. Honor reduced motion. Close or Escape in the player returns to the editable profile.

## Consequences

The in-app summary uses the first photo. Draw a separate PNG preview on a local canvas. Offer Story (9:16), Portrait (4:5) and Square (1:1). **Show name** starts on, with “My” for self. **Show photo** starts off and adds the first photo when selected. Disable Share and Save during redraw.

Share the PNG and score text through the device when supported. Otherwise offer score text with the site URL or copy the site address. Never publish a results page. See the [implementation handoff](HANDOFF.md).

## Affected files

`app/wrapped.tsx`, `app/wrapped.css`, `app/endscreen.tsx`, `app/endscreen.css` and `app/sharecard.ts`
