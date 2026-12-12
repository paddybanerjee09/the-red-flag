---
id: system
date: 2026-12-12
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

Use the Next.js App Router and TypeScript. The introduction is a server component with a static tab icon and a dark treatment of the supplied PNG. It loads no vision models.

## Decision

Future client components own preview, MediaPipe inference, Player interaction, Wrapped playback, and deterministic scoring. Load inference assets only when needed. The browser sends only validated coarse cue enums and precomputed joke values to the report endpoint. The server owns OpenAI access, request and response validation, and the server-only OPENAI_API_KEY.

## Consequences

Release preview object URLs, image references, and raw arrays on clear or replacement. Keep them out of persistence, logs, and telemetry. Bind async work to its run so stale output cannot overwrite a replacement. No identity matching or biometric profiles.

## Affected files

app/ and .env.example
