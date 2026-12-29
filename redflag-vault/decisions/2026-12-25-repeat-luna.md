---
id: repeat-luna
date: 2026-12-29
status: accepted
decision_key: wrapped-repeat-luna
tags: [privacy, local, reports, costs]
---

# Repeatable private Luna reports

## Context

The [first launcher](2026-12-25-personal-luna.md) closed after a single attempt. D270 keeps the demo on this computer. The owner requested repeat submissions without the eight-digit code. D260 still requires an explicit Generate action by the owner.

## Decision

- Keep the dedicated process on IPv4 loopback. Keep the ordinary Next route disabled. Anyone with access to the local browser can initiate a transfer, so use a trusted machine and never expose the port.
- Require every photo to pass the [browser checks](2026-12-25-person-check.md). Review the exact answers, full images and any necessary subject positions. Require fresh processing permission and confirmation of grant-only coverage for each run. Keep the session, one-use manifest, origin checks, upload bounds and [private quotas](2026-12-29-private-limits.md).
- D273 keeps grant-only coverage with no paid fallback. Use the [current limits for both passes](2026-12-29-private-limits.md), including the verified operator allocation. The server cannot establish the project balance.
- D290 carries the cycle total across UTC days, restarts and key changes until the owner confirms a new grant cycle. No automatic renewal or browser reset is available.

## Timing and accounting

Keep the reviewed resolution throughout counting and generation. Apply one deadline across both passes. Distinguish connection failures, upstream service errors and unverified counts without displaying raw diagnostics.

- Keep a local SQLite spending record in the existing private state directory outside Git. Use one transaction to check headroom and reserve the full report allowance before the first count. On first initialization carry over any earlier single attempt once at its original two-cent amount on its original UTC day. Preserve the old marker. Never read an old owner code.
- Release verified differences against the original day. Keep uncertain charges in the totals and stop new starts if reported use exceeds the approved bound. The database retains opaque individual entries for 48 hours and daily totals for 35 days, with cleanup on use. It stores no images, answers, key or raw reply.
- Distinguish access, quota, size, capacity and reply-validation failures without displaying provider diagnostics. Checking availability cannot resubmit a report. Never retry automatically.

## Consequences

An interrupted or withheld report can consume the reservation. The same persistent ledger protects the private evaluator. Keep its state directory stable. Provider access, remaining grant credits and the quality of live replies were not verified by offline tests.

## Affected files

[Local setup](../workflows/LOCAL_SETUP.md), [launcher](../../personal-server.mjs), [private service](../../lib/photo/personal.ts), [ledger](../../lib/photo/personal-budget.ts), [transport](../../lib/photo/personal-luna.ts), [review](../../app/PersonalReview.tsx) and [acceptance](../runs/ACCEPTANCE.md).
