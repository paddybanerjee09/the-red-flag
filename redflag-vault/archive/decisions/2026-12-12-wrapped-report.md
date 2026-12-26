---
id: wrapped-report
date: 2026-12-12
status: superseded
superseded_by: ../../decisions/2026-12-24-adult-photo-eligibility.md
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# One Gemini report per submitted batch

## Context

The owner chose the main questionnaire and photo submission, followed by the ten-card format from PR #8. Gemini supplies the results using local MediaPipe summaries and the quiz.

## Decision

After permission, run the local worker and submit one still at a time to the existing Gemini photo service. Only a complete batch can proceed. Bind each list of validated observations to the photo session with a signature. The final Gemini request combines those observations with face and pose counts, framing, brightness, age range, zodiac sign, gender, attraction and relationship.

Keep names, exact birthdays and landmark coordinates out of the request. Only valid scores and catalog selections may enter the player. The story uses authored wording. The system makes no biometric assessment of trustworthiness.

## Consequences

Reuse the completed story for replay, the end screen and the local share card. A change to the submitted quiz context requires fresh consent and analysis. The share card defaults to showing the name with the photo excluded. Profile reset clears the in-memory batch. No results page is published.

## Affected files

[System boundary](../../architecture/SYSTEM.md), [photo analysis](../../features/photo-analysis/CONTEXT.md), [report generation](../../features/report-generation/CONTEXT.md) and [playback](../../features/wrapped/CONTEXT.md)
