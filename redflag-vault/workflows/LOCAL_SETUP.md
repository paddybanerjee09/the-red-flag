---
id: setup
date: 2026-12-12
status: active
tags: [workflow, setup, verification]
---

# Local environment and checks

## Context

Development runs locally with Node.js and npm.

## Decision

Use the commands in [README.md](../../README.md). The scaffold needs no environment configuration. Future server secrets belong in ignored .env.local.

Use Node 22.18+ or 24 for `npm test` (built-in TypeScript stripping). Keep both runtime variants in public/wasm byte-identical to the locked @mediapipe/tasks-vision package, with its LICENSE and NOTICE. Verify new task archive contents before updating checksums in tests/assets.test.mjs. Do not fetch models or runtimes from a CDN at inference time.

## Consequences

Record commands, outcomes and blockers in [acceptance evidence](../runs/ACCEPTANCE.md).

## Affected files

README.md, package.json and .env.example
