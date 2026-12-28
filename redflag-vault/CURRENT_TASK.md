---
id: current-task
date: 2026-12-28
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: wrapped-humour
- Revision: 89
- Owner: Codex
- Objective: Make each reveal dry, specific and readable through the last word. End on the summary without advertising Premium.
- Scope: Luna instructions, compact validation, playback and PNG layout, review and regression tests. Preserve private consent, the local spending ledger and disabled public uploads.
- Repository: paddybanerjee09/the-red-flag

## Decision

- Base branch: main (4aa62ca), including merged [#19](https://github.com/paddybanerjee09/the-red-flag/pull/19).
- Feature branch: codex/wrapped-humour
- PR: Draft [#21](https://github.com/paddybanerjee09/the-red-flag/pull/21).

## Consequences

- Checks: See [acceptance](runs/ACCEPTANCE.md) for the automated checks and private writing review.
- Blockers: Main requires one approving review and dismisses stale approvals. No merge requested.
- Next action: Review [draft #21](https://github.com/paddybanerjee09/the-red-flag/pull/21) and reconcile any player changes from #20 before merge.

## Affected files

Wrapped player and summary, writing contract, exports, tests and related notes.
