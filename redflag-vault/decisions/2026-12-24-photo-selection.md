---
id: photo-selection
date: 2026-12-29
status: accepted
decision_key: photo-selection
tags: [feature, uploads, privacy, testing]
---

# Per-photo review with simulated checks

## Context

D39–D52 establish how to review one to five photos after [adult eligibility](2026-12-24-adult-photo-eligibility.md). D53–D60 specify the test setup and failure handling. These decisions apply to synthetic fixtures only. The ordinary app permits local checks on [loopback](2026-12-25-local-mediapipe.md) and previews elsewhere.

## Decision

### Selection and recovery

| Decision | Condition | Result |
| --- | --- | --- |
| D40 | One usable face without evidence of a group | Select automatically. Show a ring and allow deselection. |
| D41–D43 | Two through six detected faces | Show numbered rings and keyboard buttons. Wait for an explicit usable selection on each image. Keep the full frame only with permission from everyone shown. |
| D42, D47 | Seven or more faces or none | Require a [manual point](2026-12-26-consumer-stills.md) on a valid, non-uniform frame. Offer replacement or removal. |
| D44–D45 | Uncertain permission or a uniform frame | Hold the affected file. Never estimate age or identity. Earlier minimum face-size checks are confined to the isolated comparison. |
| D46–D47 | Review and recovery | Review in the existing picker. A technical failure also offers Retry. All remaining photos must be ready before Continue. |

### Timing

D48–D50 and D55–D59 originally covered expressions and posture. [Current local review](2026-12-25-local-mediapipe.md) checks faces and people together in five seconds per image. The isolated server comparison retains its ten-second deadline. Real mobile accuracy and latency remain unmeasured.

### Test boundary

- **D51–D54** — Use only the local Chrome harness and injected service doubles. Obtain permission and approval before local checks. Selecting or changing the target, changing files or withdrawing permission clears approval. Reconfirm once after the edits. Keep checks for unchanged files. An unchanged technical retry keeps permission. The user must explicitly continue after review.
- **D56–D57, D60** — Under [D134](2026-12-25-luna-batch.md), a manifest entry up to 4 KiB carries the chosen region or point and compact frame summary with a temporary photo ID. For the region comparison, a simulated detector sees the normalized PNG independently. Require matching counts and exactly one region with intersection over union of at least 0.50. On failure stop the batch, identify the affected photo and offer Retry, Replace or Remove. Never issue the final report for an incomplete selection.
- **D61** — An expired session clears permission and admission while keeping files, checks and selections. Show “Your session expired. Confirm permission again.” Refresh the session and eligibility only on the next explicit action after renewed permission. Never restart uploads automatically.
- **D62** — Retain the reviewed full-frame layout, paired numbered controls and inline recovery in the Chrome harness. The grid and enlargement dialog share the same upright coordinates.

## Consequences

A region match checks geometry. It cannot establish identity, adulthood, actual consent or safe content. The synthetic detector cannot support public uploads. Unselected people remain visible in the full frame, including where that photo is used in a local export. Sharing defaults are unchanged.

## Affected files

[Photo flow](../features/photo-analysis/CONTEXT.md), [system boundary](../architecture/SYSTEM.md), [report contract](../features/report-generation/CONTEXT.md), [UI guide](../design/UI_GUIDE.md) and [verification](../runs/ACCEPTANCE.md)
