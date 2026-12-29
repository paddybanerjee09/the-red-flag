---
id: mock-emergency-stop
date: 2026-12-29
status: accepted
decision_key: wrapped-mock-emergency-stop
tags: [architecture, reports, controls, testing]
---

# Sitewide emergency stop in the local mock

## Context

The [admission tests](2026-12-25-mock-admission.md) already blocked new starts during a stop. A request that had already reached the mock transport could still deliver a result. This decision governs unfinished requests across workers sharing one in-memory store.

## Decision

- **D200.** Use the existing sitewide switch. Only local tests control it. The sitewide switch is separate from cancellation of a single request.
- **D201.** Cancel pending reads, challenges, decoding, checks and generation where possible. Withhold unfinished reports even after an immediate restart. Keep duplicate claims, quotas and costs. A pending transport keeps its slot until it finishes or its lease expires. Settle late verified usage once. Leave unknown costs reserved under the existing reconciliation policy. Never resend automatically.
- **D202.** Invalidate unused approvals and upload grants. Keep the local photos, selected faces and completed reviews. Require fresh permission and an explicit action to repeat eligibility and preflight. An old credential presented after restart follows the existing expiry flow.
- **D203.** Use the existing unavailable message for a confirmed stop and the uncertain-result warning for unresolved dispatch. A stopped response requests fresh permission without exposing its cause. Ordinary service failures keep their existing behavior.
- **D204.** Keep both reviewed phone states. Show the warning above the retained photos and disable Continue until permission is checked again.

## Consequences

Each uninterrupted period has one cancellation signal. Resuming creates a new signal. A stop cannot recall requests already sent or reports already delivered. This mock does not coordinate separate processes or survive a process restart. The [initial release scope](2026-12-25-initial-screening-scope.md) is unchanged. Uploads and generation remain disabled in the ordinary Next route.

## Affected files

[Admission](../../lib/photo/admission.ts), [service](../../lib/photo/service.ts), [decoder](../../lib/photo/normalize.ts), [requests](../../app/photoRequests.ts), [review](../../app/PhotoStep.tsx), [service tests](../../tests/emergency-stop.test.ts) and [browser tests](../../tests/wrapped.browser.mjs).
