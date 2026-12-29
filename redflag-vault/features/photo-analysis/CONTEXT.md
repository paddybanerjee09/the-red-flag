---
id: photo
date: 2026-12-29
status: active
tags: [feature, uploads, mediapipe, privacy]
---

# Photo edition and upload validation

## Context

The last question requires one to five still photos. Non-loopback hosts offer previews only. On localhost the app also offers [on-device review](../../decisions/2026-12-25-local-mediapipe.md). The private launcher adds a review of answers and selections, full images, transfer permission and an operator grant confirmation before each explicit Generate action. The [Wrapped report](../report-generation/CONTEXT.md) reaches the player only after a writer and an editor pass validation.

## Decision

Require a subject age from 18 through 125 and an adult uploader declaration before mounting this screen. Choose files or take photos with a video-only camera preview on localhost or HTTPS. Stop the stream on capture, cancellation, camera switch or when the tab is hidden. Captures enter the same five-photo selection as local JPEGs. Each addition clears permission to submit.

The fifth step opens with full-width photo guidance. The [former local issue form](../../archive/decisions/2026-12-25-local-problem-form.md) has been removed. At five images use the three-over-two W in reading order. Review shows the same-person instruction in green, individual readiness and warnings, plus an enlargement dialog for precise adjustment. A full-frame image and its hit area share one shrink-wrapped container. Letterboxing belongs outside this container. Selection is relative to the upright image even when resizing, changing orientation or switching between the grid and the dialog.

In the simulated flow, show the [conditional data notice](../../decisions/2026-12-25-mock-disclosure.md) when at least one file is present, including during selection review. Keep permission separate from the expandable panel. Reset consent on every selection change. After permission, check [eligibility](../../decisions/2026-12-24-adult-photo-eligibility.md) before starting a worker. Stop on failure or cancellation. Private mode pairs the transfer notice with photo permission. Keep the answers and selection details accessible before Generate and the [operator grant declaration](../../decisions/2026-12-29-private-limits.md) separate from processing permission. Local and public preview modes never offer Generate.

A deliberate submission starts processing immediately. During processing, show six randomly ordered 2.4-second beats without repeats. Finish the active beat once a validated response arrives. If the beats run out, the final bar stays pending. The two-second final fill requires a reviewed result. Cancel or exit aborts the run and removes its playback timers. Retained selections require renewed permission on cancellation. The bars are independent of provider progress.

Apply the [local person check](../../decisions/2026-12-25-person-check.md) after permission and explicit action. Run MediaPipe Face and EfficientDet-Lite0 on each upright frame in one short-lived worker per batch. A lone face is selected automatically only if there is no evidence of another person. Groups require an explicit choice. Keep up to six numbered face suggestions. Require manual placement when suggestions are absent. Accept a [deliberate point](../../decisions/2026-12-26-consumer-stills.md) on any non-blank reviewed frame, including outside all suggestions. A uniform frame needs replacement or removal. Technical failures offer Retry. The simulated browser flow injects workers and responses.

Review a full-frame preview with numbered selections. Keep IDs and checks for unchanged files, including after removal or reordering. Replacement gets a new ID even with identical bytes. Retry only the affected check. If a target changes on retry, clear permission. Manual points are relative to the upright full photo and stay with the same file. The ordinary loopback app stops on the selection screen. The private launcher validates the selection and file without running Python. In the simulated flow, Continue requires every retained photo to be ready.

In tests, submit all retained files with their ordered selections in [one in-memory batch](../../decisions/2026-12-25-luna-batch.md) after local review. The [picker](../../decisions/2026-12-26-consumer-stills.md) accepts stills through 64 MiB, 72 MP and 16,384 pixels per side. It prepares a bounded upright PNG copy for additional formats and for JPEG, PNG and WebP outside 12 MiB, 4 MP or 8,192 pixels per side. Only the reviewed file enters the batch. The server and review worker still reject files above 16 million pixels. The normalized PNGs have a separate 60 MiB combined budget. The private launcher also limits each converted PNG to 20,000,000 bytes. Reject animation, malformed files, mismatched formats, URLs and image IDs. A short-lived server process normalizes orientation, flattens transparency and strips metadata. Mock safety checks cover originals and normalized PNGs. Legacy comparison tests recheck each suggested region on the normalized PNG with an independent mock. A mismatch stops the batch and offers recovery on the affected photo. Preflight consumes the eligibility approval. The upload consumes its own five-minute grant before reading files. A deliberate new attempt requires fresh approval and a new challenge. Expiration requires renewed permission without losing local selections.

An optional [isolated Python comparison](../../decisions/2026-12-25-face-recheck-evaluation.md) checks Chrome selections against freshly detected regions and quality on the normalized full frames. It runs only on the approved fixture set. The server detector in the mock flow remains a test double.

## Consequences

Use synthetic fixtures for the simulated flow and the approved public sample outside Git for real-model checks. The separate process needs deployment-level resource isolation. Configure request size limits at ingress and shared rate limiting for multiple instances.

[Shared mock controls](../../decisions/2026-12-25-mock-admission.md) limit small checks, bytes, jobs, generation starts and spend separately. Limit active jobs to one per session and two sitewide. Keep failed reviews and selections in the tab and show known waits above the picker. Keep request bodies out of logs, analytics and error reports.

## Affected files

`app/PhotoStep.tsx`, `app/ReportWait.tsx`, `app/PersonalReview.tsx`, `app/PhotoReview.tsx`, `app/portrait.tsx`, `app/api/photo/`, `lib/vision/`, `lib/photo/`, `public/models/` and `public/wasm/`
