---
id: git
date: 2026-12-12
status: active
tags: [git, review, workflow]
---

# Branch, commit, review, and merge workflow

## Context

Contributors share main and a single active feature record.

## Decision

Verify the repository root, current main, Git identity, hooks, remote reachability, and any accessible main protection settings. Branch from current main for each independently reviewable slice. Stage explicit paths or hunks, inspect staged diff and run checks. Include affected memory and evidence.

## Consequences

Open a draft PR after the first coherent commit when authorized and possible. Keep scope, verification, and issues current. Require explicit approval on the exact PR plus passing checks. Renew approval for material changes. Preserve hooks and protections. Configure required PR review where permitted or recommend it. Report actual protection verification and local versus remote state.

## Affected files

AGENTS.md and [task record](../CURRENT_TASK.md)
