---
id: offline-writing-evaluation
date: 2026-12-29
status: accepted
decision_key: wrapped-offline-writing-evaluation
tags: [feature, reports, writing, testing]
---

# Offline comparison of Wrapped replies

## Context

The [offline SDK tests](2026-12-25-offline-luna-adapter.md) already covered serialization and cost settlement. A single book fixture could not show whether distinct sets of photo references and writing survive the same request and playback path.

## Decision

- **D220–D223.** Generate seven drawings in memory. Use a bright close-up without pose, five gym shots with towels hanging over benches and a wristwatch only in Photo 3, and a cluttered bedroom with a phone partly under a book. Simulate face detections, observations, screening and provider replies. Check the sources against a separate list for each drawing.
- **D224–D225, D227.** Keep nine complete handwritten reports under one fixed synthetic questionnaire. For each set use the low branch at 12 and the high branch at 53/54/46 and 94/16/89 in Cheater Score, Odds of Getting Caught and Alibi Credibility order. Only the high fixtures have a candidate. Changing replies leaves each set’s writer request identical. The text-only editor sees the draft. None of the examples supply prompt instructions, production scoring or fallback copy.
- **D226.** Check the writing in both branches, including the complete candidate for the high path and each reason and chart caption for the low path. Apply normalized line comparison across the whole report, including any unselected candidate. Keep titles and clock values outside that comparison.

## Consequences

Both parsers reject citations outside the submitted batch. If the reply invents an observation and cites it consistently, only the separate check against the known drawings catches the mismatch. This check is test-only. It cannot establish accuracy on new photos or judge the quality of future model writing.

D228–D232 proposed a fourth set moving the watch from Photo 3 to Photo 4. An unmentioned watch makes that comparison inconclusive. The [rehearsal](2026-12-25-offline-rehearsal.md) records the manual rubric. No live calls, spending or launch authorization.

D233–D235 plan an on-demand local review page outside Git. Show synthetic thumbnails, the request summary and a separate evidence checklist. Keep expected details out of the request. Reuse the gym story for the fourth case and move the watch and its photo references only. Stop on an automatic failure. Review the writing together and show an inconclusive result separately. [D236](2026-12-25-offline-rehearsal.md) later authorized this rehearsal and local page.

## Affected files

[Drawings](../../tests/luna-drawings.ts), [synthetic examples](../../tests/luna-examples.ts), [offline comparison](../../tests/luna-evaluation.test.ts), [shared parser](../../app/story.ts), [duplicate tests](../../tests/story.test.ts) and [acceptance evidence](../runs/ACCEPTANCE.md).
