---
id: reports
date: 2026-12-12
status: active
tags: [feature, openai, validation]
---

# Literal observations and local demo descriptions

## Context

The model describes only visible features. Editorial text stays in the application.

## Decision

Use the Responses API with structured outputs, store disabled, a hashed pseudonymous session and a server-only key. A closed 27-feature schema rejects extra keys, duplicates, malformed values and unexpected IDs. Drop evidence text. Omitted items become unknown. Only present features at or above 0.80 visibility and adequate image quality can trigger a card. Sum configured weights without redistribution and cap at 100.

## Consequences

These are editorial points for photo styling. Show a neutral card if nothing qualifies. Use the reviewed demo text only in keyless mode. Failure, refusal and invalid output offer a new selection or a story-only run.

## Affected files

lib/photo/calibration.ts, lib/photo/service.ts, tests/calibration.test.ts and .env.example
