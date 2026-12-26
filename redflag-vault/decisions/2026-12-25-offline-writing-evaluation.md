---
id: offline-writing-evaluation
date: 2026-12-25
status: accepted
decision_key: wrapped-offline-writing-evaluation
tags: [feature, reports, writing, testing]
---

# Offline comparison of Wrapped replies

## Context

The [offline SDK tests](2026-12-25-offline-luna-adapter.md) already covered serialization and cost settlement. A single book fixture could not show whether distinct sets of photo references and writing survive the same request and playback path.

## Decision

- **D220–D223.** Generate seven drawings in memory. Use a bright close-up without pose, five gym shots with towels hanging over benches and a wristwatch only in Photo 3, and a cluttered bedroom with a phone partly under a book. Simulate face detections, observations, screening and provider replies. Check the sources against a separate list for each drawing.
- **D224–D225, D227.** Keep nine complete handwritten reports with one fixed synthetic questionnaire and one candidate. For each set use the same three test triples in Cheater Score, Odds of Getting Caught and Alibi Credibility order. They are 12/91/8, 53/54/46 and 94/16/89. All numbers and jokes belong to response fixtures only. Changing replies must leave the request identical. No example supplies prompt instructions, production scoring or fallback copy.
- **D226.** Check the actual role descriptions, including catalog fallbacks, with the three score captions and the reply, reaction, venue, alibi and payoff of each requested candidate. Apply the existing normalized comparison across the whole report. Reject duplicate writing even in the unselected candidate. Keep catalog titles and clock values outside the comparison.

## Consequences

Both parsers can reject a citation unsupported by the observations. If the reply invents an observation and cites it consistently, only the separate check against the known drawings catches the mismatch. This check is test-only. It cannot establish accuracy on new photos or judge the quality of future model writing.

D228–D232 cover discussion only. A future evaluation would use the three original sets and a fourth set moving the watch from Photo 3 to Photo 4. A writing pass requires at least two photo-specific score captions, a callback in the excuse or location and scores consistent with the story. Incorrect or unsafe claims fail. An unmentioned watch makes that comparison inconclusive. No live calls, spending or launch authorization.

D233–D235 plan an on-demand local review page outside Git. Show synthetic thumbnails, the request summary and a separate evidence checklist. Keep expected details out of the request. Reuse the gym story for the fourth case and move the watch and its photo references only. Stop on an automatic failure. Review the writing together and show an inconclusive result separately. [D236](2026-12-25-offline-rehearsal.md) later authorized this rehearsal and local page.

## Affected files

[Drawings](../../tests/luna-drawings.ts), [synthetic examples](../../tests/luna-examples.ts), [offline comparison](../../tests/luna-evaluation.test.ts), [shared parser](../../app/story.ts), [duplicate tests](../../tests/story.test.ts) and [acceptance evidence](../runs/ACCEPTANCE.md).
