---
id: system
date: 2026-12-12
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

The Next.js client holds profile answers and the completed photo results in memory. The static homepage hydrates into the questionnaire.

## Decision

Use the [Gemini processing boundary](../decisions/2026-12-12-photo-results.md). GET /api/photo sets an opaque 30-minute HttpOnly session cookie and reports vision availability. POST accepts one consented still image per request. It streams progress and validated cards without caching. The browser aborts stale runs on cancellation or exit.

## Consequences

The server uses a private Gemini key. After consent and file validation it sends the normalized image to Google Gemini. The server maps validated findings to [photo cards](../features/report-generation/CONTEXT.md). Playback requires a completed response for each photo. All questionnaire answers stay in the browser.

## Affected files

app/api/photo/, lib/photo/, app/PhotoStep.tsx and lib/story.ts
