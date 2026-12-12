---
id: system
date: 2026-12-12
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

The Next.js client holds answers, selected files and the completed story in memory. The [Wrapped report decision](../decisions/2026-12-12-wrapped-report.md) defines the data boundary.

## Decision

1. `GET /api/photo` sets a 30-minute HttpOnly session cookie and reports whether a server key is configured.
2. After consent, the browser runs [local MediaPipe processing](../features/photo-analysis/CONTEXT.md). Landmark coordinates stay inside the worker. Only frame orientation, brightness, face count and pose count leave it.
3. `POST /api/photo` accepts one still per image request. The server sends a normalized PNG to Gemini and streams progress, validated results and a session-bound signature over the observations.
4. A final JSON POST to the same route uses `X-Photo-Request: wrapped`. Validate a maximum 8 KiB payload, quiz fields, frame summaries and signed observations. Gemini receives the summaries, labels and catalog to [select the report](../features/report-generation/CONTEXT.md). Keep the entered name, exact age and birthday out of both request types.

## Consequences

Keep the key server-side and responses uncached. Abort stale work on cancellation or exit. Open [Wrapped](../features/wrapped/CONTEXT.md) only after every stage succeeds. Playback, replay and PNG generation use the completed local story. Starting over clears answers, files and results.

## Affected files

`app/api/photo/`, `lib/photo/`, `lib/vision/`, `app/PhotoStep.tsx`, `app/questionnaire.tsx` and `app/story.ts`
