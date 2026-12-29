---
id: contextual-wrapped
date: 2026-12-29
status: accepted
decision_key: wrapped-game-results
tags: [feature, reports, playback, testing]
---

# Contextual scores and Alibi Credibility

## Context

D68–D78 retired the scenario questions and weighted score table. The [reviewed story](2026-12-29-reviewed-stories.md) keeps a stable result and updates its meaning, branch and presentation.

## Decision

- Choose a single integer Cheater Score from 0–100 after reading every reviewed frame. Use the ordinary interpretation as well as the comic one. A recurring arrangement is one motif. An object, profile answer or face has no assigned score.
- Scores through 49 route to the low path. From 50, independently choose Odds of Getting Caught and Alibi Credibility. A convincing alibi scores higher. Relate it to the exact excuse already sent.
- Use a sparse scene’s framing, clothing or staging when little else is visible. Never attribute real conduct to anatomy, infer attraction from appearance or invent visible evidence.
- Keep the accepted numbers fixed through predictions, navigation, summaries, exports and replay. Never reroll a result to match an expectation.

## Consequences

Validate scores and the matching branch at every boundary. Withhold mixed, incomplete or invalid responses. The labels in a private evaluation express desired story direction. They cannot establish fidelity.

## Affected files

[Report contract](../features/report-generation/CONTEXT.md), [validator](../../lib/photo/reply.ts), [story](../../app/story.ts) and [playback](../features/wrapped/CONTEXT.md).
