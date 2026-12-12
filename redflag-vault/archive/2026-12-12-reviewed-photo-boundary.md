---
id: reviewed-photo-boundary
date: 2026-12-12
status: superseded
superseded_by: 2026-12-12-photo-processing
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# Separate reviewed photos from assessment choices

## Context

The calibration brief adds server vision immediately after image selection and allows the game without photos.

## Decision

The browser keeps the profile and random seed. The vision route may send a reviewed, hash-pinned demo to OpenAI. The separate [Wrapped text route](../features/report-generation/CONTEXT.md) sends only date partner pronouns and selected scenario text. Arbitrary uploads need explicit consent and affirmative local safety decisions on the identical canonical bytes before transfer. An absent evaluator disables them even with the flag on.

## Consequences

The vision model supplies literal observations only. The application scores photo themes independently of the game. The previous browser-only decision is superseded. Do not merge any lab measurements into story scoring.

## Affected files

[System boundary](../architecture/SYSTEM.md) and [photo analysis](../features/photo-analysis/CONTEXT.md)
