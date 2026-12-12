---
id: memory
date: 2026-12-12
status: active
tags: [workflow, memory, decisions]
---

# Selective retrieval and task lifecycle

## Context

The index is the sole routing catalog. The current task file is the sole tracked task record.

## Decision

After applicable agent instructions, read the index, then the current task, then only relevant notes. Start a feature by filling the task record. Serialize unrelated agent-led features. Multiple contributors may work in scoped branches feeding the active feature PR. One lead updates the record. Before overwriting, reread it, compare task ID and revision, and increment revision. Overwrite stale working text and move durable findings into relevant notes.

Keep the task active through review. After the host confirms the exact feature PR merged, refresh main and verify task ID and revision before returning task fields to idle. Advance the revision and retain its history in Git. A closed or abandoned PR needs explicit disposition. Clear through an authorized housekeeping write or a cleanup-only PR under branch protections. While cleanup awaits approval or merge, report `cleanup_pending` and queue the next feature. Cleanup PRs require no follow-up cleanup.

## Consequences

Use the [note template](../templates/NOTE.md) and aim for fewer than 200 lines per note. Store finalized decisions in decisions/YYYY-MM-DD-topic.md with stable decision_key and status accepted. Keep one accepted decision per key. Mark replaced notes superseded, add superseded_by, move them into archive, and update links and index together. Exclude archive from normal retrieval. Index every active managed Markdown file, updating it when a note is added, moved, or retired. Keep credentials, personal photos, and raw model outputs out.

## Affected files

[Index](../_INDEX.md) and [task record](../CURRENT_TASK.md)
