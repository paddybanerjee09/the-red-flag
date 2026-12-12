---
id: gemini-processing
date: 2026-12-12
status: accepted
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# Preview locally and submit to Google Gemini

## Context

The photo step previously hid the file picker behind a separate deployment flag and a permission form.

## Decision

Show the picker immediately. Keep previews local until the uploader confirms permission for Gemini and submits. Require that consent on the server. A single server key enables both image input and a separate caption request. Send only the normalized still for visual observations. The caption uses date partner pronouns and three anonymous scenarios.

## Consequences

The entered name and self choice personalize prompts in the browser. Neither is sent to Gemini. Preserve sample integrity checks, local fallback descriptions without credentials and independent scoring. A failed generation never substitutes observations for a different image.

## Affected files

[System boundary](../architecture/SYSTEM.md), [photo analysis](../features/photo-analysis/CONTEXT.md) and [report generation](../features/report-generation/CONTEXT.md)
