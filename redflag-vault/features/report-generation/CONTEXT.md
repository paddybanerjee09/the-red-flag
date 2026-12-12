---
id: reports
date: 2026-12-12
status: active
tags: [feature, openai, validation]
---

# Literal observations and local demo descriptions

## Context

Vision describes visible details. A separate text request can phrase the closing line for the dating assessment.

## Decision

Use the Responses API with structured outputs, store disabled, a hashed pseudonymous session and a server-only key. A closed 27-feature schema rejects extra keys, duplicates, malformed values and unexpected IDs. Drop evidence text. Omitted items become unknown. Only present features at or above 0.80 visibility and adequate image quality can trigger a card. Sum configured weights without redistribution and cap at 100.

POST /api/wrapped accepts only the attraction choice and three scenario indices. Map the attraction answer to the date partner’s pronouns. Send those pronouns and the three authored prompts and answers to OpenAI with storage disabled. Keep photos, names, birthdays, scores and subject gender out of this request. Show the local ending on timeout, missing credentials or invalid output.

## Consequences

These are editorial points for photo styling. Show a neutral card if nothing qualifies. Use the reviewed demo text only in keyless mode. Failure, refusal and invalid output offer a new selection or a story-only run.

## Affected files

lib/wrapped-report.ts, app/api/wrapped/, lib/photo/calibration.ts, lib/photo/service.ts, tests/calibration.test.ts and .env.example
