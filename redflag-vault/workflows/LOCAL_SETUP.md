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

Use the commands in [README.md](../../README.md). Local previews and the assessment work without credentials. Use Node 22.18+ or 24 for TypeScript tests. Keep optional live vision credentials in ignored .env.local.

## Consequences

Record commands, outcomes and blockers in [acceptance evidence](../runs/ACCEPTANCE.md).

## Affected files

README.md, package.json and .env.example
