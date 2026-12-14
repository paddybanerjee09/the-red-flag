---
id: current-task
date: 2026-12-13
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: continuous-wrapped
- Revision: 34
- Owner: Claude
- Objective: Play Wrapped card changes as one continuous scene, without the demo branch content.
- Scope: Scene transitions, swipe navigation, round controls and 100% sizing in the player. The Jensen demo stays on `claude/demo-jensen` and is never merged.
- Repository: paddybanerjee09/theredflag

## Decision

- Base branch: main (`a9e1cef`), including merged [#13](https://github.com/paddybanerjee09/theredflag/pull/13).
- Feature branch: `claude/continuous-wrapped`
- PR: draft against main.

## Consequences

- Checks: See [acceptance evidence](runs/ACCEPTANCE.md).
- Blockers: Live reports need a Gemini key the API accepts. The local `AQ.` key returns 401.
- Next action: Review the draft PR. Require explicit approval and passing checks before merging.

## Affected files

app/wrapped.tsx, app/wrapped.css, tests/wrapped.browser.mjs and project notes.
