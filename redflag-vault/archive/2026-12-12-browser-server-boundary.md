---
id: browser-server-boundary
date: 2026-12-12
status: superseded
superseded_by: 2026-12-12-reviewed-photo-boundary
tags: [architecture, privacy, reports]
decision_key: browser-server-boundary
---

# Keep image analysis in the browser

## Context

Photo runs use visual cues to make jokes about the image. Report generation only needs the inputs to those jokes.

## Decision

Use Next.js for the application boundary. Process images and raw landmarks in the browser. Send only validated coarse cues and precomputed gag values to server-side report generation.

## Consequences

Image previews and raw landmarks live only for the active run. Application code owns scoring. The report service handles phrasing, and a local fallback keeps results usable without it.

## Affected files

[System boundary](../architecture/SYSTEM.md), [photo analysis](../features/photo-analysis/CONTEXT.md), and [report generation](../features/report-generation/CONTEXT.md).
