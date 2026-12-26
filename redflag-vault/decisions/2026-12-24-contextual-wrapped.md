---
id: contextual-wrapped
date: 2026-12-24
status: accepted
decision_key: wrapped-game-results
tags: [feature, reports, playback, testing]
---

# Contextual scores and Alibi Credibility

## Context

The owner withdrew the scenario questions after D63. D71 and D72 replaced the proposed points table, score bands and prewritten captions. This decision covers the simulated report and its presentation. The [eligibility](2026-12-24-adult-photo-eligibility.md) and [per-photo](2026-12-24-photo-selection.md) requirements still apply.

## Decision

| Decision | Owner choice | Effect |
| --- | --- | --- |
| D68, D73, D78 | Replace the third statistic with Alibi Credibility. Keep the reviewed layout and standard reveal. | Card five asks “How well does the alibi hold up?” One tap or Next reveals the percentage and its line. Remove the six patches. |
| D69, D71, D72 | Use the visual context of the set. Count each distinct cue once. Let the model choose the numbers and write the lines. | Treat repeated details as one motif. No weights, randomness, score bands, stock captions or questionnaire scoring. Maintain the same intensity throughout. |
| D74 | Supply all three results and captions in one response. Keep the other four selections for now. | The scheme, chance of being caught and strength of the alibi describe a staged story. Never assess a real person’s fidelity, character or sexuality. Retain the existing role, partner, location and excuse catalog. |
| D75 | Keep the accepted results fixed during a run. A fresh analysis can differ. | Reuse the same in-memory story for navigation, replay, the results list and PNGs. No persistent photo or result cache. |
| D76 | Limit each caption to 90 characters. Reject incomplete replies. | Require three distinct single lines of plain text without links and all seven result values. Reject the entire response on invalid input. No automatic retry or substitute text. |
| D77 | Use framing or lighting when no prop stands out. | Every valid frame supplies those fields. Never invent a visible prop or score someone from a face, body, clothing or profile answer. |

## Consequences

D99 extends the original role and partner selections with [contextual role writing and local partner selection](2026-12-24-custom-roles.md). The score rules still apply.

The [report contract](../features/report-generation/CONTEXT.md) is exercised with test doubles. The legacy per-image theme cards do not contribute numbers or captions to Wrapped. The mock tests check the instructions, validation and [presentation](../features/wrapped/CONTEXT.md). They cannot establish whether a model interprets the scene correctly or writes good material. The exact Luna prompt, live schema, sample results and provider integration still require separate review.

## Affected files

`lib/photo/report.ts`, `app/story.ts`, `app/wrapped.tsx`, `app/wrapped.css`, `app/endscreen.css`, `app/sharecard.ts` and the service, story and browser tests.
