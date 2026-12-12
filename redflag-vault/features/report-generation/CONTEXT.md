---
id: reports
date: 2026-12-12
status: active
tags: [feature, gemini, validation]
---

# Visible details in uploaded photos

## Context

Gemini describes visible details. Those findings determine the photo cards, scores and observations.

## Decision

Use Gemini generateContent with a server-only key. Send inline image data and a closed 27-feature schema. Enforce array length, numeric bounds and evidence length in the local parser to stay within the provider’s schema complexity limit. Reject extra keys, duplicates, malformed values and unexpected IDs. Drop evidence text. Omitted items become unknown. Only present features at or above 0.80 visibility and adequate image quality can trigger a card. Sum configured weights without redistribution and cap at 100.

Only POST /api/photo can produce results. The player consumes the completed batch. Neither a separate caption request nor a random seed is used.

## Consequences

These are editorial points for photo styling. Show a neutral card if nothing qualifies. Failure, refusal and invalid output offer a new selection or a return to the preceding step.

## Affected files

lib/gemini.ts, app/api/photo/, lib/photo/calibration.ts, lib/photo/service.ts, lib/story.ts, tests/calibration.test.ts and .env.example
