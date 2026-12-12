---
id: ui-guide
date: 2026-12-12
status: active
tags: [design, ui, accessibility, satire]
---

# Canonical interface and interaction guide

## Context

Keep individual results legible as satire in isolation. These requirements govern implementation, styling, interface copy, and interactions.

## Decision

### Introductory home page

- Keep the opening page highly minimal. Center a single column on a near-black canvas with generous space. The header contains the supplied logo and its slogan, “Don't get your hopes up.” Render the dark lettering in white and preserve the folded red flag. The browser tab shows only “Red” and the flag.
- Place one solid red button directly below the slogan. The label is “Have suspicions?” Keep it disabled until a later feature provides a destination.
- Write the introduction and page description in a deadpan research tone. Move from dating filters to loyalty, then describe the computer vision premise in plain technical language. Let a specific methodological detail carry the joke. Avoid scare quotes, punchline cues, and explanations of the satire on the home page.
- Keep presets, analysis, navigation, and the verdict bar out of the introduction. The following inspection and playback rules apply to future result screens.

### Web layout and viewport

- Give the desktop preset sidebar and main inspection pane independent scrolling. Preserve relevant positions when switching cases.
- Center lists and methodology copy within a readable maximum width.
- Pin the active verdict bar across the bottom on desktop and mobile. Reserve enough space for the final row and controls, including safe-area insets.
- Center Wrapped slides in a bounded portrait frame on wide screens.
- Place a compact two-column preset grid above the breakdown on narrow screens, and place presets before upload in the initial flow.

### Color, surface, and typography

- Use stepped dark neutrals for canvas, cards, and popovers, with restrained shadows.
- Tint the result header with the image’s dominant color and fade to the base dark before detail rows.
- Reserve bright green for Run, Replay, and the active signal row. Keep Player muted and dense and use saturated color blocks in Wrapped.
- Use tabular numerals for percentages, weights, and timestamps.
- Clamp long preset and signal labels to two lines and preserve access to their full text.

### Shape and framing

- Use square preset and input thumbnails with subtle inner borders. Reserve circular crops for fictional portraits or archetypes.
- Use pills for filters, replay triggers, and the Player/Wrapped switch.
- Use abstract swatches, crops, and mock gauges in Wrapped.

### Mouse, keyboard, and touch

- Reveal secondary row actions on pointer hover and keyboard focus. Keep them visible on touch devices.
- Use ArrowLeft and ArrowRight to navigate Wrapped, Space to pause/resume, and Escape to close. Show Previous, Next, Pause or Resume, and Close buttons.
- Support side-edge tap zones while keeping explicit controls unobscured.
- Show high-contrast focus rings on every interactive row, chip, and slide control.
- Use instant slide cuts when reduced motion is requested.

### Wrapped pacing and Player inspection

- Show progress segments at the top of the story stage.
- Give each slide one oversized number and one short deadpan line.
- Show the signal log as a tracklist. Highlight the active row in green. Place its explanation beside the list on desktop or below it on mobile.
- Give each preset or signal row one short second-line tag, such as “Lighting bias.”

### Screenshot and satire

- Put satire cues directly in slide headlines, result labels, and signal subtitles so cropped screenshots still read as jokes.
- Omit share-card buttons and one-click poster exports.
- Place a plain-language explanation of why appearance cannot predict cheating one click from the bottom verdict bar.

## Consequences

Verify layouts at narrow and wide viewports and exercise keyboard, touch, reduced motion, and isolated screenshots as the interactive features are built.

## Affected files

app/ and [SPEC.md](../../SPEC.md)
