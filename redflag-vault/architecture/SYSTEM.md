---
id: system
date: 2026-12-12
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

The Next.js client holds profile and scenario answers in memory. The static homepage hydrates into the questionnaire.

## Decision

Use the [Gemini processing boundary](../decisions/2026-12-12-gemini-processing.md). GET /api/photo sets an opaque 30-minute HttpOnly session cookie and reports vision availability. POST accepts an exact demo ID or one consented still for analysis. It streams progress and validated cards without caching. The browser aborts stale runs on cancellation or exit.

## Consequences

The server uses a private Gemini key. After consent and file validation it sends the normalized image to Google Gemini independently of the assessment. The [Wrapped text endpoint](../features/report-generation/CONTEXT.md) derives partner pronouns and anonymous scene descriptions from four selections for an optional caption. Name, birth date and zodiac sign stay in the browser.

## Affected files

app/api/photo/, lib/photo/, app/PhotoStep.tsx and lib/story.ts
