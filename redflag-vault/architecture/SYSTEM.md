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

Use the [reviewed photo boundary](../decisions/2026-12-12-reviewed-photo-boundary.md). GET /api/photo sets an opaque 30-minute HttpOnly session cookie and reports capabilities. POST accepts an exact demo ID or, when fully provisioned, one consented still. It streams progress and validated cards without caching. The browser aborts stale runs on cancellation or exit.

## Consequences

The default installation has no safety evaluator, so arbitrary photos are rejected before decoding. The server keeps the API key private. Vision receives images independently of the assessment. The [Wrapped text endpoint](../features/report-generation/CONTEXT.md) derives partner pronouns and scene descriptions from four selections for an optional OpenAI caption. Name, birth date and zodiac sign stay in the browser.

## Affected files

app/api/photo/, lib/photo/, app/PhotoStep.tsx and lib/story.ts
