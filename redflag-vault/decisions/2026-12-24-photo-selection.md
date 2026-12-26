---
id: photo-selection
date: 2026-12-25
status: accepted
decision_key: photo-selection
tags: [feature, uploads, privacy, testing]
---

# Per-photo review with simulated checks

## Context

D39–D52 establish how to review one to five photos after [adult eligibility](2026-12-24-adult-photo-eligibility.md). D53–D60 specify the test setup and failure handling. These decisions apply to synthetic fixtures only. The ordinary app still supports only local previews.

## Decision

### Selection and recovery

| Decision | Condition | Result |
| --- | --- | --- |
| D40 | One usable face | Select automatically. Show a ring and allow deselection. |
| D41–D43 | Two through six detected faces | Show numbered rings and keyboard buttons. Wait for an explicit usable selection on each image. Keep the full frame only with permission from everyone shown. |
| D42, D47 | Seven or more faces, none, insufficient quality or uncertain permission | Hold that photo. Offer replacement or removal and preserve other checks. Never estimate age or identity. |
| D44–D45 | Minimum quality | Test at least 96 pixels of face width on the oriented analysis image and at least 0.70 for detection and presence. Require both eye regions, nose and mouth. Cropped hair, forehead or chin can pass. |
| D46–D47 | Review and recovery | Review in the existing picker. A technical failure also offers Retry. All remaining photos must be ready before Continue. |

### Optional descriptions and timing

- **D48, D55** — Keep one strongest supported expression. The vocabulary is smile, one eye closed, raised brows, parted lips, both eyes closed and lips pressed. Missing or tied cues yield unknown.
- **D49, D55, D59** — A pose requires detection, presence and relevant joint visibility of at least 0.70. The pose nose must fall in exactly one face region and that face must have exactly one matching pose. Only shoulder tilt, raised hand and arms crossed are supported. Keep a usable face if pose is missing, uncertain, unavailable or timed out. Discard joint coordinates.
- **D50, D58** — Test separate deadlines of 5 seconds per face check, 2 seconds per optional pose check and 10 seconds per server recheck. Cached mobile targets are 5 seconds for one review and 20 seconds for five. Actual model accuracy and mobile latency remain unmeasured.

### Test boundary

- **D51–D54** — Use only the local Chrome harness and injected service doubles. Obtain permission and approval before local checks. Selecting or changing the target, changing files or withdrawing permission clears approval. Reconfirm once after the edits. Keep checks for unchanged files. An unchanged technical retry keeps permission. The user must explicitly continue after review.
- **D56–D57, D60** — Under [D134](2026-12-25-luna-batch.md), a manifest entry up to 4 KiB carries the chosen region and compact frame summary with a temporary photo ID. A simulated detector sees the normalized PNG independently. Require matching counts and exactly one region with intersection over union of at least 0.50. On failure stop the batch, identify the affected photo and offer Retry, Replace or Remove. Never issue the final report for an incomplete selection.
- **D61** — An expired session clears permission and admission while keeping files, checks and selections. Show “Your session expired. Confirm permission again.” Refresh the session and eligibility only on the next explicit action after renewed permission. Never restart uploads automatically.
- **D62** — Retain the reviewed full-frame layout, paired numbered controls and inline recovery in the Chrome harness. Five photos require scrolling on a phone.

## Consequences

A region match checks geometry. It cannot establish identity, adulthood, actual consent or safe content. The synthetic detector cannot support public uploads. Unselected people remain visible in the full frame, including where that photo is used in a local export. Sharing defaults are unchanged.

## Affected files

[Photo flow](../features/photo-analysis/CONTEXT.md), [system boundary](../architecture/SYSTEM.md), [report contract](../features/report-generation/CONTEXT.md), [UI guide](../design/UI_GUIDE.md) and [verification](../runs/ACCEPTANCE.md)
