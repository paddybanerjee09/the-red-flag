---
id: overview
date: 2026-12-24
status: active
tags: [product, onboarding]
---

# Product intent and current scope

## Context

Cheater Wrapped uses a deadpan research voice throughout the experience.

## Decision

Ask about age, gender, attraction and relationship before the photo question. Adults can preview one to five photos locally. On localhost, [MediaPipe review](../decisions/2026-12-25-local-mediapipe.md) also lets them check face selections and supported cues on the device. The [eligibility decision](../decisions/2026-12-24-adult-photo-eligibility.md) limits the submission and report flow to mocked tests.

## Consequences

In tests, open [nine full-screen cards](../features/wrapped/CONTEXT.md) directly after the report succeeds. The end screen offers all seven results, replay, profile editing and an optional PNG export with a local preview.

## Affected files

app/page.tsx and [specification](../../SPEC.md)
