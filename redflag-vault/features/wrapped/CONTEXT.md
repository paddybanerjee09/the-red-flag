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

Use visible progress, buttons, edge taps and keyboard controls. In portrait, stack the question and result. In landscape, split them across the screen. A forward action starts the reveal and a subsequent action advances after it completes. Holding the background pauses the animation and its cues. Reduced motion skips the sequence. Close or Escape restores focus to **View Wrapped**. Previous preserves revealed answers. Replay clears all guesses and interactions while retaining the report.

Play card changes as one continuous scene. Colours fade, the backdrop shapes, marquee and first photo glide, and prompts enter word by word. An inert copy of the outgoing card lifts away while the live card rises in. Do not use the View Transitions API for this: Chrome routes input to the root while one runs, which swallows taps and drags for the duration. Swipes navigate. The 100% result uses a narrower number size.

Cheater Score and getting caught offer optional range estimates. Clear six individual lavender patches, or use forward controls once per patch. Zoom into the catalog location on a local SVG map. Drag the mystery piece to join the first uploaded photo and the archetype emblem. Select the piece then its outline for a non-drag alternative. Forward controls also join the pieces. The three Premium labels have no result data or payment action.

## Consequences

The intro, summary and conclusion show all submitted files via local object URLs. Share a cover before a result, a dedicated poster after a reveal or the summary at the end. Draw a PNG in a local canvas. Offer Story (9:16), Portrait (4:5) and Square (1:1). **Show name** starts on with the entered name, including for self. **Show photo** starts off and adds the first photo when selected. Disable Share and Save during redraw.

Share the preview PNG with the website origin through the device when supported. Otherwise share or copy only the website origin. Never publish a results page. See the [implementation handoff](HANDOFF.md).

## Affected files

`app/wrapped.tsx`, `app/wrapped.css`, `app/endscreen.tsx`, `app/endscreen.css` and `app/sharecard.ts`
