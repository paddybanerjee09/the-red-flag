---
id: overview
date: 2026-12-12
status: active
tags: [product, onboarding]
---

# Product intent and current scope

## Context

Cheater Wrapped uses a deadpan research voice throughout the experience.

## Decision

The questionnaire ends with one to five required photos. Gemini uses validated visible details, local MediaPipe summaries and quiz context to select one [Wrapped report](../decisions/2026-12-12-wrapped-report.md) for the selection.

## Consequences

Open [ten full-screen cards](../features/wrapped/CONTEXT.md) directly after the report succeeds. The end screen offers all seven results, replay, profile editing and an optional PNG export with a local preview.

## Affected files

app/page.tsx and [specification](../../SPEC.md)
