---
id: wrapped-handoff
date: 2026-12-12
status: active
tags: [feature, wrapped, handoff]
---

# Handoff: Wrapped end cards (PR #8)

## Context

Branch `claude/end-cards` (draft PR #8) adds the Cheater Wrapped cards, a tap-to-reveal full-screen player, an end screen and a share card. The content follows the team's list in [wrap_category.md](../../wrap_category.md) and can still change. The rules that outlast this PR are in the [Wrapped note](CONTEXT.md). This note covers what was built and what is still open.

## Decision

### What the branch adds

1. **New question.** "Who is X into?" (Guys, Girls or Both) is question 3 of 5. It only picks the "Cheating with" pool.
2. **Ten cards.** Intro, Cheater Score, go-to excuse, getting caught, lavender relationship probability, cheater type, cheat where, cheating with, Premium and summary.
3. **Tap to reveal.** Each result card opens on its question with a "?" placeholder. Tap, click, Space, the right arrow or Next reveals the answer; the next press moves on. Revealed answers stay revealed when going back, and Replay hides them again.
4. **Full screen.** Cards fill the window on every device. Landscape screens put the question on the left and the reveal on the right; portrait screens stack them. A card scrolls only when its content is taller than the screen, which so far happens only for the summary at 320×568 and 844×390.
5. **End screen.** Opened from the last card. It shows both scores, a numbered list of every result, the locked Premium rows and the profile, with Replay, Edit profile and Start over.
6. **Share card.** Drawn on a canvas in the tab in Story (9:16), Portrait (4:5) or Square (1:1). The name is shown by default and the photo is opt-in. Share and Copy link point to the site, never to a page of results.
7. **Premium.** Seven locked rows, each a label over blurred placeholder bars: physiological tests, couple prediction, how many fish are in their sea, what kind of feature, how they'll get caught, sticky situation, and the Hinge extension. Unlock only says "Premium is coming soon."

### Where it lives

| File | Role |
|---|---|
| `app/story.ts` | Seeded story (`makeStory(seed, gender, into)`), all content pools, `premium` list |
| `app/wrapped.tsx` / `.css` | Card player, reveal state, full-screen layout |
| `app/endscreen.tsx` / `.css` | End screen and share controls |
| `app/sharecard.ts` | Canvas drawing and export of the share card |
| `app/questionnaire.tsx` / `.css`, `app/artwork.tsx` | The "into" question and renumbered steps |
| `app/globals.css` | Shared `.visually-hidden` class |

To change content, edit the pools in `app/story.ts`. Each card is one entry in the `slides` array in `app/wrapped.tsx`. Set `reveal: true` to hide the answer behind the placeholder. `heading` holds the question and `hero` the answer.

## Consequences

### Open questions for the team

- **Renamed archetypes:** "crystal bitch" became The Crystal Girl, "lababdu" The Labubu Guy, "disord mod" The Discord Mod and "Matcha dubai influencer" The Dubai Matcha Influencer.
- **Results per run:** results are random for each run and stay fixed only through Replay and profile edits. They could be made stable per name instead.
- **Premium:** no payment flow exists yet. The Hinge extension row came from the first list and is missing from `wrap_category.md`; keep it or drop it. "What kinda feature" is shown as "What kind of feature" until its meaning is clear.

### Before merge

- Merge needs explicit approval of PR #8.
- `runs/ACCEPTANCE.md` is append-only and also changed in #4, #5 and #6, so expect a conflict there.
- The SPEC Sharing row overlaps with #6.
- Codex's #7 and #9 add a separate `app/Wrapped.tsx` flow. That path collides with `app/wrapped.tsx` on case-insensitive filesystems, so the team needs to pick one Wrapped.
- `next dev` and `next build` insert a block into `AGENTS.md`. Revert it with `git checkout -- AGENTS.md` before committing.

### How to verify

Run `npm run lint`, `npm run typecheck` and `npm run build`. Then play a run in the browser at phone, tablet and desktop sizes, with and without reduced motion. The most recent results are in `runs/ACCEPTANCE.md`.

## Affected files

[Wrapped note](CONTEXT.md), [UI guide](../../design/UI_GUIDE.md), [acceptance log](../../runs/ACCEPTANCE.md), `SPEC.md`, `README.md`
