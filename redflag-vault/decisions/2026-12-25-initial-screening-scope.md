---
id: initial-screening-scope
date: 2026-12-29
status: accepted
decision_key: wrapped-initial-screening-scope
tags: [architecture, privacy, safety]
---

# Photo safeguards for the initial release

## Context

The owner narrowed the initial implementation plan after reviewing screening options. [D145](2026-12-25-luna-batch.md) covers simulated decisions on synthetic photos.

## Decision

Exclude Project Arachnid and independent CSAM screening from the initial release. This removes provider enrollment, fingerprint lookups and a separate classifier from the planned work. No replacement screening service is planned.

Keep the age and permission checks, local photo review, file limits and face selection rules. Preserve the [mock admission and spending controls](2026-12-25-mock-admission.md), including one-use grants, rate limits and duplicate protection. Keep the existing simulated checks on originals and normalized images. Tests must still stop on a missing, uncertain, blocked, late or mismatched verdict and exercise the data-free escalation signal.

## Consequences

The ordinary Next route has no live uploads or generation. Loopback stops at on-device review. Other hosts allow previews only. The [private launcher](2026-12-25-personal-luna.md) has separate consent and operator controls. Incident response, handling of reported or suspected material, retention, disclosures and review of applicable requirements remain open before any public release. Keep research and restricted procedures out of the repository.

## Affected files

[Photo specification](../../SPEC.md#photo-edition), [mock batch](2026-12-25-luna-batch.md) and [task record](../CURRENT_TASK.md).
