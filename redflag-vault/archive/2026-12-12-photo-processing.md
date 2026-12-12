---
id: photo-processing
date: 2026-12-12
status: superseded
superseded_by: 2026-12-12-gemini-processing
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# Send validated photo uploads directly to vision

## Context

The previous photo route required an unavailable local classifier for all personal uploads.

## Decision

Keep the server opt-in, vision key and uploader consent. After file validation and normalization, send the PNG directly to OpenAI. Do not request or simulate a local content verdict. Continue to verify demo hashes and use the reviewed descriptions when no key is present.

## Consequences

The app cannot claim that it screened an image. The provider can decline a request. Keep photo observations separate from assessment scoring. The browser retains the profile and seed. The Wrapped text route receives only the attraction choice and three scenario indices.

## Affected files

[System boundary](../architecture/SYSTEM.md) and [photo analysis](../features/photo-analysis/CONTEXT.md)
