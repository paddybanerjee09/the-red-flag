---
id: wrapped
date: 2026-12-25
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

The app stops at photo previews or on-device review on loopback. In browser tests, submission opens the full-screen player once the [simulated report](../report-generation/CONTEXT.md) is complete. The player receives one story, the profile and local files.

## Decision

Play nine cards in order. Start with the intro, then reveal Cheater Score, go-to excuse, getting caught, Alibi Credibility, cheater type, location and partner. Finish with the summary poster. **See everything & share** opens the end screen with all seven results, the profile and sharing controls.

Use visible progress, buttons, edge taps and keyboard controls. In portrait, stack the question and result. In landscape, split them across the screen. A forward action starts the reveal and a subsequent action advances after it completes. Holding the background pauses the animation and its cues. Reduced motion skips the sequence. Close or Escape restores focus to **View Wrapped**. Previous preserves revealed answers. Replay clears all guesses and interactions while retaining the report.

Only revealed result cards can show [numbered photo labels](../../decisions/2026-12-24-wrapped-photo-references.md). A tap or keyboard activation pauses the player and opens the referenced local photo with its details. Keep this pause independent of pointer holds. Close or Escape restores focus to the label without changing cards. Omit sources from the summary, conclusion and exports.

Keep the live card interactive during every change. Fade the previous background colour and lift a still, inert copy of a settled card. A second change within the entrance drops the copy and briefly pauses background motion. Use that lighter path for backward navigation and returning to revealed answers on compact screens. Returning to an answer does not replay its reveal. Keep first reveals, swipe navigation and hold to pause. Avoid the View Transitions API here because Chrome routes input to the root while one runs. The 100% result uses a narrower number size. See the [playback audit](PERFORMANCE.md).

Cheater Score asks about the ambition of the plan. It and getting caught offer optional range estimates. Card five asks “How well does the alibi hold up?” A single tap, Next, Space or right arrow reveals Alibi Credibility and its line. There is no guess or additional game on this card. Card three shows the first-person reply, read time and reaction. Allow 160 characters per line and 60 for the alibi. Keep longer replies legible and leave the card vertically scrollable on smaller screens. Card seven zooms into a generic building and pin on a local SVG map. Show the [selected venue, check-in time, alibi and payoff](../../decisions/2026-12-24-candidate-scenes.md). Drag the mystery piece to join the first uploaded photo and the archetype emblem. Select the piece then its outline for a non-drag alternative. Forward controls also join the pieces.

The [standalone review](../../decisions/2026-12-25-luna-workshop.md) also mounts the real player outside the app. A validated story and its matching synthetic files come from a separate private build. File-mode exports allow downloads without site links or native sharing.

## Consequences

Cards six and eight each show one [role](../../decisions/2026-12-24-custom-roles.md). Keep each title and line paired with its own sources. New partner titles use the puzzle piece. Keep catalog symbols for existing titles. Carry only the chosen candidate through the player, end screen and PNGs. Reuse the formatted scene details in the results list and individual PNGs. The summary keeps its shorter text.

The profile shows age, gender, attraction, relationship and the photo selection. Back cancels a draft. Any saved change to age, gender, attraction or relationship requires a new submission before reopening the player. The Crystal Girl retains her role with the D31 line “The quartz was clear. The explanation was not.”

The player shares one object URL per file across intro, puzzle, sources, summary, conclusion and replay. Release the URLs when the player closes. Share a cover before a result, a dedicated poster after a reveal or the summary at the end. Each individual statistic poster uses the accepted value and line. The combined PNG retains its two headline numbers, Cheater Score and getting caught. The Story summary keeps the entire score line. Fit long copy by remeasuring the headline and details together. Draw a PNG in a local canvas. Offer Story (9:16), Portrait (4:5) and Square (1:1). **Show name** starts on with the entered name, including for self. **Show photo** starts off and adds a square crop of the first photo when selected. Display the [short share warning](../../decisions/2026-12-25-mock-disclosure.md) independently of action feedback in both composers. Keep it out of exports. Disable Share and Save during redraw.

Share the preview PNG with the website origin through the device when supported. Otherwise share or copy only the website origin. Never publish a results page. See the [implementation handoff](HANDOFF.md).

## Affected files

`app/wrapped.tsx`, `app/wrapped.css`, `app/PhotoViewer.tsx`, `app/endscreen.tsx`, `app/endscreen.css` and `app/sharecard.ts`
