---
id: face-recheck-evaluation
date: 2026-12-25
status: accepted
decision_key: wrapped-isolated-face-recheck
tags: [testing, mediapipe, privacy, architecture]
---

# Isolated face recheck evaluation

## Context

D181 identified two gaps in the [simulated selection check](2026-12-24-photo-selection.md). A rectangle alone cannot confirm usable face details. Five independent ten-second waits could also outlast the browser’s 45-second deadline. D182–D186 authorize a local experiment only. Application uploads, production integration and live generation remain closed.

## Decision

- **D182 and D186.** Keep the [Chrome review](2026-12-25-local-mediapipe.md) and Python evaluation separate. The test driver captures compact browser observations and the actual numbered selection in memory, closes Chrome and runs the existing local PNG normalizer. It starts one isolated Python interpreter with the bundled face model per batch. Each batch holds one to five normalized PNGs, up to [60 MiB combined under D269](2026-12-25-personal-luna.md). Pass only a count, byte lengths and the image bytes over stdin. Python receives no browser detections, identifiers, file names or questionnaire.
- **D183.** Derive regions independently on the oriented image at a maximum side of 2,048 pixels. Set both detection and presence to 0.70 and request seven detections for overflow. Match the count of all faces, including those too small to select. Allow one to six. Require exactly one rectangle with intersection over union of at least 0.50 against the browser selection, irrespective of detection order. Then require at least 96 pixels of width and in-frame eye, nose and lip landmarks for that selection on both sides. Withhold the batch if any photo fails.
- **D184.** Recalculate framing and brightness in Python. Keep an expression only when both sides agree. Otherwise use unknown. Omit posture from the comparison. On-device pose review stays available. Raw landmarks and blendshape scores stay within each detector.
- **D185.** Start a single ten-second deadline before launching Python. Include model initialization, transfer, inference, process exit and comparison. The shared deadline also caps each serial check. Reject late, malformed or incomplete results without automatic retry. Measure full-frame normalization separately. No application timeouts have changed.

## Consequences

The two runtimes use the same model. Agreement checks reproducibility and selected geometry, with no identity, age, consent or content-safety determination. Pillow and browser resizing may differ near thresholds. Python socket checks are an extra diagnostic guard. A host would still need isolation and controls on native code, memory, time and network access.

The [local procedure](../workflows/LOCAL_SETUP.md) uses synthetic fixtures and one approved public adult example outside Git. [Results](../runs/ACCEPTANCE.md) measure this desktop only. Before integrating any detector, settle the full upload and screening budget, handling of disagreements, the source of cues used by both report and citation validation, and hosting capacity. The application and the mock report service do not use this test adapter.

## Affected files

[Browser harness](../../tests/mediapipe.browser.mjs), [comparison](../../tests/face-comparison.mjs), [process adapter](../../tests/face-recheck.mjs), [worker](../../lib/photo/face_recheck.py), [Node tests](../../tests/face-recheck.test.mjs) and [Python tests](../../tests/test_face_recheck.py).
