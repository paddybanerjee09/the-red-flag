---
id: reports
date: 2026-12-12
status: active
tags: [feature, openai, validation]
---

# Server report phrasing and local fallback

## Context

Short deadpan lines accompany jokes scored by application logic.

## Decision

Validate an allowlisted request of coarse cues and joke values and validate bounded response text. Keep OPENAI_API_KEY server-only. Provide a local fallback for both run types.

## Consequences

Exclude photos, raw landmarks, names, and user identifiers from requests. The model phrases reports and application code owns scores and weights.

## Affected files

app/ and .env.example
