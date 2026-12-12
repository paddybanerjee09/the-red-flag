---
id: photo-results
date: 2026-12-12
status: superseded
superseded_by: 2026-12-12-wrapped-report
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# Open Wrapped directly from Gemini photo analysis

## Context

The owner chose photo results with replay and sharing. The photo submission ends the questionnaire.

## Decision

Keep previews in the browser until the uploader consents and submits. The server verifies consent and uses its Gemini key to request observable features for each normalized still. Map validated features to photo cards on the server. Commit the batch only when all selected photos succeed. The first card opens immediately.

## Consequences

Profile answers stay local. No additional answers or generated date scenarios enter the report. Replay, summary and share use only completed results. Missing credentials and failed requests cannot yield results. A valid response with insufficient visible detail produces a neutral card.

## Affected files

[System boundary](../architecture/SYSTEM.md), [photo analysis](../features/photo-analysis/CONTEXT.md) and [playback](../features/wrapped/CONTEXT.md)
