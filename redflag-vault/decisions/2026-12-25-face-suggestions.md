---
id: face-suggestions
date: 2026-12-29
status: accepted
decision_key: wrapped-face-suggestions
tags: [photos, privacy, local, reports]
---

# Subject selection on this computer

## Context

Requiring two detectors to find the same face excluded people in angled, dim or partially obscured photos. A suggestion helps locate a person. It cannot establish who someone is, their age, their consent or whether the selected point actually falls on a person. This replaces the detector requirements of [D266](2026-12-25-personal-luna.md) for the local demo.

## Decision

| ID | Choice | Implementation status |
| --- | --- | --- |
| D270 | Start with a repeatable demo on this computer. | Loopback only. The public route stays disabled. The [repeat launcher](2026-12-25-repeat-luna.md) requires fresh approval for each submission. |
| D271 | Use the Wrapped writing instructions together for a single story. | Use the [reviewed story](2026-12-29-reviewed-stories.md) with a separate text editor. Count each input separately. |
| D272 | Let the uploader point to anyone in the photo, including when a suggestion is wrong. | Available after the still is decoded and permission has been given. |
| D273 | Grant credits only. | Apply [current two-pass limits and per-run declarations](2026-12-29-private-limits.md). |
| D274 | Local Face and person suggestions. | Removed Pose, expression extraction and the launcher’s Python recheck. One browser worker per batch. Keep file checks, orientation, size limits and selection validation. |
| D275 | Auto-select a single suggestion unless the person detector indicates a group. Require a choice for two through six. | Offer a manual point on every reviewed image, including zero or seven or more detections and absent suggestions on a decoded frame. A failed or timed-out worker needs recovery. |
| D276 | Every photo must have a clear subject. | Retain the rest and require an explicit correction. The original suggestion to have Luna return failed photo numbers was superseded during the D280 review. |
| D277 | Send a location only for a group choice or manual tap. | Use the centre of a selected group region or the manual point on the upright full frame. Measure right and down in percentages from the top left. A lone automatic choice omits the field. |
| D278 | Implement the first local slice and verify offline. | Includes selection, transport shape, tests and notes. No billing or response changes, live tests, public release or new allowance. |
| D279 | Let a tap inside the selected ring place a marker, even on a close-up. | Measure the tap against the full oriented image. The numbered button restores the suggestion. Clear permission on changes. |
| D280 | Review per-photo rejection and recovery before transfer. | Review only. The owner subsequently clarified that the website should flag photos before the first input count. |

## Consequences

The browser shows each selected point and allows keyboard adjustment. A change invalidates permission and admission. The server validates the ordered selection against the approved manifest, normalizes the original, and checks the resulting frame orientation category. The generated request includes framing and a browser brightness estimate. No landmarks, rectangles, detector counts, expression scores or posture labels are added by MediaPipe. The local application no longer needs a Python installation. Historical comparison tools remain isolated for fixture testing.

A missed subject in a group can still yield just one suggestion. The uploader can override it by tapping the intended person. A manual marker is a hint. The [person check](2026-12-25-person-check.md) supports groups. The [picker](2026-12-26-consumer-stills.md) rejects uniform frames and permits a deliberate point on other valid stills. The D281–D283 proposal to use a generated rejection has been withdrawn.

## Affected files

[Photo review](../../app/PhotoReview.tsx), [local vision](../../lib/vision/), [request assembly](../../lib/photo/report.ts), [service](../../lib/photo/service.ts), [launcher](../../personal-server.mjs), [tests](../../tests/) and [acceptance evidence](../runs/ACCEPTANCE.md).
