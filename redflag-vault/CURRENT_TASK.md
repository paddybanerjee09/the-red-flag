---
id: current-task
date: 2026-12-12
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: vision-lab
- Revision: 14
- Owner: Codex
- Objective: Verify browser-only face and posture measurements on one to five local photographs.
- Scope: Local MediaPipe worker, geometry, validation, aggregation and development-only /vision-test. Share optional still camera capture with onboarding. Inference remains lab-only.
- Repository: paddybanerjee09/theredflag

## Decision

- Base branch: main (`d12baa6`)
- Feature branch: `codex/vision-lab`
- PR: [Draft #4](https://github.com/paddybanerjee09/theredflag/pull/4) against main.

## Consequences

- Checks: 24 tests, lint, typecheck and build passed. Chrome verified local inference, responsive inspection, privacy, cleanup, retry and production 404. See [acceptance evidence](runs/ACCEPTANCE.md).
- Blockers: None for the requested handoff. Prior task cleanup_pending on [draft #3](https://github.com/paddybanerjee09/theredflag/pull/3). This authorized reconciliation supersedes its proposed idle revision 10.
- Next action: Review draft #4 and the [measurement heuristics](features/photo-analysis/MEASUREMENTS.md). Await explicit approval before merge. Do not apply the stale idle reset from #3 over this active record.

## Affected files

app/vision-test/, app/Camera.tsx, app/Camera.module.css, app/portrait.tsx, lib/vision/, local model and WASM assets, tests and vault notes.
