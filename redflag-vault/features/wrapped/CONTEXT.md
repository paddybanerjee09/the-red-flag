---
id: wrapped
date: 2026-12-12
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

A run can be replayed as a full-screen card story. The [handoff](HANDOFF.md) records the current build and open questions.

The first end-card set is a placeholder built from team ideas. The profile's Play button opens ten cards: intro, Cheater Score, go-to excuse, odds of getting caught, lavender relationship probability, cheater type, cheat where, cheating with, locked Premium categories and a summary poster. `app/story.ts` holds the team's content pools.

## Decision

Keep playback in a client component with progress, keyboard and touch controls, and a satire headline on every slide.

## Consequences

Restore focus on close and cut instantly under reduced motion.

- One random seed per run picks every result, so Replay and profile edits keep the same story. The photos and answers never feed results. Gender only chooses Playboy, Playgirl or Player.
- Question 3 asks who they are into. Guys, Girls or Both picks the "Cheating with" archetype pool, and the excuse pronoun follows the archetype.
- Premium categories show their label with a blurred placeholder, never a fake result. Unlock says Premium is coming soon; there is no payment flow.
- Navigation is manual: arrows, Escape, edge tap zones and visible Previous and Next controls. No autoplay.
- Result cards open on their question with a tap-to-reveal placeholder. Tapping, Space, the right arrow or Next reveals the answer first, then moves on. Going back keeps answers revealed; Replay hides them again.
- Cards fill the screen. Landscape screens split question and reveal into two columns; portrait screens stack them.
- Next on the last card opens the end screen: both scores, a numbered list of every result, the profile, and Replay, Edit profile and Start over.
- `app/sharecard.ts` draws the share card on a canvas in the tab, in Story, Portrait or Square. The preview is the exact export. The name is on by default and the photo is opt-in. A long name shrinks the title, and the Story card drops its one-liner when space runs out.
- Share uses the Web Share API with the image where supported, else shares or copies the site link. No results page is ever published.

## Affected files

app/wrapped.tsx, app/wrapped.css, app/endscreen.tsx, app/endscreen.css, app/sharecard.ts, app/story.ts, app/questionnaire.tsx and [UI guide](../../design/UI_GUIDE.md)
