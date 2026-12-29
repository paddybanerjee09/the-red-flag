---
id: overview
date: 2026-12-29
status: active
tags: [product, onboarding]
---

# Product intent and current scope

## Context

Cheater Wrapped uses a deadpan research voice. Only the footer and spouse overlay share the approved disclaimer.

## Decision

Start with a first name. Ask age, gender, attraction and relationship before the photo question. Confirm the uploader is an adult before allowing selection of 1–5 permitted stills. The ordinary site supports previews, with [on-device review](../decisions/2026-12-25-local-mediapipe.md) on loopback. Only the [private launcher](../decisions/2026-12-25-repeat-luna.md) offers Generate. A separate evaluator uses a fixed plan under the [same private limits](../decisions/2026-12-29-private-limits.md).

## Consequences

Use one [reviewed story](../decisions/2026-12-29-reviewed-stories.md) for all six reveals and the summary. Scores through 49 explore willingness and opportunity. Scores from 50 examine an excuse, odds of getting caught, alibi, type and mystery partner. [Playback](../features/wrapped/CONTEXT.md) exposes only the current result for sharing, with a cover before any reveal and a branch-specific final poster. Replaying or exporting makes no new request. A profile change requires renewed permission and a new submission.

## Affected files

app/page.tsx and [specification](../../SPEC.md)
