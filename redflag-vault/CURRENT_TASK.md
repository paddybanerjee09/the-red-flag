---
id: current-task
date: 2026-12-13
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: photo-signal
- Revision: 36
- Owner: Claude
- Objective: Make the photos, not the quiz, drive the Wrapped results.
- Scope: A 74-label photo schema, a per-label scoring rubric in the final request, shuffled catalog lists and Gemma 4 31B as the default model. The model still returns the numbers, and there are no automatic retries, per SPEC.
- Repository: paddybanerjee09/the-red-flag

## Decision

- Base branch: main (`c28161f`), including merged [#15](https://github.com/paddybanerjee09/the-red-flag/pull/15).
- Feature branch: `claude/photo-signal`, stacked on `claude/cleanup-after-15` (#16)
- PR: draft against main.

## Consequences

- Checks: See [acceptance evidence](runs/ACCEPTANCE.md).
- Blockers: —
- Next action: Try real photos with the new labels. Require explicit approval and passing checks before merging.

## Affected files

lib/photo/calibration.ts, lib/photo/report.ts, lib/photo/service.ts, lib/gemini.ts, tests, README and notes.
