---
id: current-task
date: 2026-12-12
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: vision-lab
- Revision: 12
- Owner: Codex
- Objective: Verify browser-only face and posture measurements on one to five local photographs.
- Scope: Local MediaPipe worker, geometry, validation, aggregation and development-only /vision-test. Keep onboarding unchanged.
- Repository: paddybanerjee09/theredflag

## Decision

- Base branch: main (`d12baa6`)
- Feature branch: `codex/vision-lab`
- PR: [Draft #4](https://github.com/paddybanerjee09/theredflag/pull/4) against main.

## Consequences

- Checks: [Repository and asset preflight](runs/ACCEPTANCE.md).
- Blockers: None for the requested handoff. Prior task cleanup_pending on [draft #3](https://github.com/paddybanerjee09/theredflag/pull/3). This authorized reconciliation supersedes its proposed idle revision 10.
- Next action: Build the local worker and development inspector, then verify in Chrome.

## Affected files

app/vision-test/, lib/vision/, local model and WASM assets, tests and vault notes.
