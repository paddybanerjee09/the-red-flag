---
id: current-task
date: 2026-12-26
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: environment-and-agent-guidance
- Revision: 36
- Owner: Codex
- Objective: Keep environment files local and record Next.js upgrade guidance.
- Scope: Setup docs and agent instructions.
- Repository: paddybanerjee09/the-red-flag

## Decision

- Base branch: main (`0792b86`)
- Feature branch: `codex/environment-and-agent-guidance`
- PR: [Branch PR](https://github.com/paddybanerjee09/the-red-flag/pulls?q=head%3Acodex%2Fenvironment-and-agent-guidance)

## Consequences

- Checks: git check-ignore confirmed .env.example and .env.local match .env*. git diff --cached --check passed.
- Blockers: —
- Next action: Review the setup and guidance changes.

## Affected files

Environment template, Git exclusions, setup notes and AGENTS.md.
