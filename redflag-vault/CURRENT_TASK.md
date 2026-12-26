---
id: current-task
date: 2026-12-26
status: active
tags: [task, workflow]
---

# Single tracked task record

## Context

- Task ID: luna-wrapped
- Revision: 86
- Owner: Codex
- Objective: Diagnose and reduce pauses when navigating Wrapped on desktop and phones.
- Scope: [Playback performance](features/wrapped/PERFORMANCE.md), local photo resources and transition, gesture and accessibility checks. Keep reviewed files and exports intact. Preserve the [private launcher](decisions/2026-12-25-repeat-luna.md), spending controls and disabled public uploads.
- Repository: paddybanerjee09/the-red-flag

## Decision

- Base branch: main (0792b86), including merged [#16](https://github.com/paddybanerjee09/the-red-flag/pull/16).
- Feature branch: codex/luna-wrapped
- PR: The owner requested publication of the completed work to main, including the setup changes in [#18](https://github.com/paddybanerjee09/the-red-flag/pull/18).

## Consequences

- Checks: [Acceptance evidence](runs/ACCEPTANCE.md) covers the production Chrome benchmark, twelve viewport and motion combinations, URL cleanup, private launcher and offline checks. No new live requests or API charges.
- Blockers: Phone timing used Chrome emulation. Some long frames remain. A physical device recording would help evaluate GPU and memory pressure. Manual placement depends on uploader judgment. Native HEIC decoding depends on browser support. Live evidence covers the authorized samples only. The owner confirmed grant coverage. Provider billing was not independently verified. The private launcher has no independent content screening. Public access still requires hosting, proxy and bandwidth verification, shared controls, supported locations, data-handling review and incident arrangements. GitHub reported main unprotected. Recommend required PR review.
- Next action: Review residual frame gaps on physical phones when available. The earlier eight live batches are complete. Further live use requires fresh authorization and grant coverage. Keep the cycle total intact pending confirmation of a new grant. Keep public uploads and paid fallback disabled. Keep legal research in chat.

## Affected files

Wrapped playback benchmark, transitions, focus timing, puzzle dragging, portrait URL lifetime, consumer still intake, local full-frame PNG copies, manual subject correction, selection-aware playback and export crops, compact private response, refusal and incomplete-report handling, adaptive PNG encoding, size and timeout recovery, private launcher, consent review, durable spending ledger, SDK transport, loopback tests, private rehearsal generator, offline review page source, synthetic comparison fixtures, independent evidence tests, duplicate-line checks, offline Luna adapter, shared bounded reads, SDK pin and lockfile, local problem form, mock admission, sitewide cancellation, budget and quota controls, the review client and notices, onboarding and review controls, still image checks, on-device MediaPipe Face and EfficientDet-Lite0, supported manual selection and a separate historical Python comparison, selection validation, in-memory batch, injected safety checks, combined photo observations and mock reporting and writing instructions, role catalog and validation, local partner and scene selection, time formatting, illustrated map, numbered photo labels and local viewer, playback, PNG composition, tests, specification and project notes.
