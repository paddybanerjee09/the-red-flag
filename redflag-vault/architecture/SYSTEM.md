---
id: system
date: 2026-12-12
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

Use the Next.js App Router and TypeScript. The prerendered homepage hydrates an interactive questionnaire. The browser holds answers and the required portrait in React state for the active run.

## Decision

The photo picker decodes local files and creates temporary preview URLs. Future client components own MediaPipe inference, Player interaction, Wrapped playback, and deterministic scoring. Load inference assets only when needed. The browser sends only validated coarse cue enums and precomputed joke values to the report endpoint. The server owns OpenAI access, request and response validation, and the server-only OPENAI_API_KEY.

## Consequences

The development-only vision lab follows the [worker decision](../decisions/2026-12-12-vision-worker.md). Its detectors run independently of the production questionnaire and have no reporting endpoint.

Release preview object URLs, image references, and raw arrays on clear or replacement. Keep them out of persistence, logs, and telemetry. Bind async work to its run so stale output cannot overwrite a replacement. No identity matching or biometric profiles.

## Affected files

app/ and .env.example
