---
id: person-check
date: 2026-12-29
status: accepted
decision_key: wrapped-local-person-detection
tags: [photos, local, privacy, validation]
---

# Check for people before sending any photos

## Context

The owner wants The Red Flag to flag unsupported images before the first provider transfer. The count would already disclose photos. A manual tap alone cannot distinguish a missed person from an empty scene. This refines [D270–D280](2026-12-25-face-suggestions.md). Review all selections again before submission.

## Decision

The [consumer still update](2026-12-26-consumer-stills.md) replaces D287 and the misplaced-marker warning. Keep both detectors for suggestions. A deliberate marker on the decoded, non-blank photo can resolve a miss.

| ID | Owner choice | Result |
| --- | --- | --- |
| D284 | Run a local person detector alongside Face. | Run both on the same full, oriented image after permission. Keep Pose, expression extraction and Python out of the demo. |
| D287 as amended | Resolve a missed detection before submitting. | Accept a deliberate point on any valid non-uniform frame. A uniform frame requires removal or replacement. |
| D286 | Use EfficientDet-Lite0 at 0.50. Either detector can support the subject. | Keep Face detection and presence at 0.70. Allow face-only close-ups and manual selection on a detected person with a hidden face. These are starting thresholds. |
| D288 | Ask for a choice when the person detector finds someone else. | One face plus two or more person boxes or a person box away from that face requires a choice. Send a point even if the uploader chooses the only numbered ring in that group. |
| D289 | Keep the numbered face rings and inline warning. | Request a choice on incomplete files. Leave person outlines hidden. |

## Consequences

- One restricted browser worker serves a batch. No scores, person boxes, extra model output or person counts leave review. Keep the existing suggestion count in the local manifest. Only manual choices and groups include a position in the count and generation requests. Keep the single automatic choice unmarked.
- The browser uses the centre of the face suggestion to test whether a lone person box covers it. It measures taps in the upright image. Face suggestions still stop at six. With seven face detections hide the rings and require a manual point.
- Keep valid photos and checks when one fails. A decoded frame with no suggestions permits manual review. Offer Retry on a technical failure. Resolve all errors and incomplete choices before dispatch. Clear permission after edits.
- These are browser checks for the local demo. Rectangles include some background. Models can miss a person or mistake another object for one. This does not establish identity, age or permission. A modified client can bypass browser checks. No new server detector, public deployment, billing changes or restored allowance.
- The [versioned int8 model](https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite) ships with its [license](../../public/models/efficientdet_lite0.txt) and a pinned digest. The app fetches the model from its own origin. See the [upstream model card](https://huggingface.co/litert-community/MediaPipe-ObjectDetector-EfficientDet-Lite0) and [asset checks](../../tests/assets.test.mjs).

## Affected files

[Worker](../../lib/vision/vision.worker.ts), [coordinate checks](../../lib/vision/people.ts), [photo selection](../../lib/vision/review.ts), [photo review](../../app/PhotoReview.tsx), [private launcher](../../personal-server.mjs) and [acceptance evidence](../runs/ACCEPTANCE.md).
