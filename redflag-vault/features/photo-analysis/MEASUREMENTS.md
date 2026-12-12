---
id: vision-measurements
date: 2026-12-12
status: active
tags: [feature, mediapipe, geometry, verification]
---

# Vision lab measurement conventions

## Context

These measurements describe a single image. Perspective, framing, lens distortion, occlusion and lighting all affect them. They have no scoring or behavioural meaning.

## Decision

Use zero-based MediaPipe indices. The origin is the top left of the decoded image. Convert normalized points to equal-axis pixels with `Pᵢ = (xᵢ W, yᵢ H)` before doing geometry. W and H are the original decoded width and height. Increasing x goes right and increasing y goes down. Store overlay lines in normalized coordinates so they follow the viewer transform.

- `D(i,j)` is Euclidean distance between pixel points, `M(i,j)` their midpoint. `tilt(i,j)` is the clockwise angle of their line from horizontal, wrapped to [−90°, 90°). Ratios and blendshape coefficients are dimensionless.
- The inspector shows relative depth as returned by the model. Use 3D distances only on points with common units and origin, such as one pose's world landmarks. Face, body and world depth are separate frames.
- Required points must be in the image, including its edges. Require presence ≥ 0.5 when supplied. Pose also requires visibility ≥ 0.5. Face Landmarker supplies no usable visibility score in this runtime. Ignore its placeholder zero. These thresholds are lab heuristics.
- Reject a photograph for measurements when either model finds multiple subjects. Do not pair people across models. A missing face or pose disables just its own measurements. Cropping and weak landmarks exclude the affected rows. Invalid geometry, missing coefficients, division by zero and unreliable data yield `null` with a reason.
- Estimate global brightness from mean `0.2126 R + 0.7152 G + 0.0722 B` on a 32 × 32 sample. Below 20 or above 245 on the 0–255 scale, exclude measurements. Backgrounds can bias this heuristic. A missing estimate leaves the exposure check unresolved.

### Face

Require one face. Discard collapsed face and iris spans. When available, absolute pitch or yaw above 40° suppresses projected face geometry and expression estimates. Keep rotation diagnostics visible. A missing transform leaves the rotation check unresolved.

| Measurement | Required inputs and formula | Limitation |
| --- | --- | --- |
| Relative face width | D(234,454) / W | Cheek span depends on the crop. |
| Relative face height | D(10,152) / H | Forehead to chin excludes hair. |
| Relative eye separation | D(468,473) / D(234,454) | Iris centres shift with gaze. |
| Eye inclination | tilt(468,473) | Camera roll shifts the baseline. |
| Cheek asymmetry | abs(D(1,234) − D(1,454)) / D(234,454) | Zero means equal projected nose-to-cheek distances. This only samples one pair. |
| Head pitch | atan2(R₃₂, R₃₃) | Camera-relative X rotation. |
| Head yaw | atan2(−R₃₁, hypot(R₁₁, R₂₁)) | Camera-relative Y rotation in [−90°, 90°]. |
| Head roll | atan2(R₂₁, R₁₁) | Camera-relative Z rotation has a different sign convention from image tilt. |

Head angles use the full facial transformation matrix, with no individual landmark pair. Read its upper 3 × 3 block in column-major order, normalize each column to remove scale and require determinant ≥ 0.999. R entries above use one-based row and column subscripts. Decompose `R = Rz(roll) Ry(yaw) Rx(pitch)` in degrees. When hypot(R₁₁, R₂₁) falls below 10⁻⁶, pitch and roll cannot be separated and both are missing.

### Expression

Require one face, the listed in-frame anchors and all named coefficients in [0,1]. The overlays locate the region. Coefficients come from the model directly. Left and right refer to the subject and reverse on mirrored images.

| Measurement | Anchors | Formula | Limitation |
| --- | --- | --- | --- |
| Smile intensity | 61, 291 | mean(mouthSmileLeft, mouthSmileRight) | Averages the two corners. |
| Smile asymmetry | 61, 291 | abs(mouthSmileLeft − mouthSmileRight) | Discards side. |
| Inner brow elevation | 107, 336 | browInnerUp | Excludes outer brow motion. |
| Eye narrowing | 159, 145, 386, 374 | mean(eyeSquintLeft, eyeSquintRight) | Lids can be obscured. |
| Mouth openness | 13, 14 | jawOpen | Jaw movement can differ from lip separation. |

### Posture

Require one pose and reliable scores for all listed landmarks. All quantities are 2D projections.

| Measurement | Required inputs and formula | Limitation |
| --- | --- | --- |
| Shoulder inclination | tilt(11,12) | Sensitive to camera roll. |
| Torso inclination | From M(23,24) to M(11,12), atan2(Δx, −Δy) in degrees | Clockwise from screen up. Requires visible hips. |
| Left elbow | Interior angle 11–13–15 in degrees | Forearm depth can shorten a segment. |
| Right elbow | Interior angle 12–14–16 in degrees | Same projection limitation. |
| Lateral head offset | (x of P₀ − x of M(11,12)) / D(11,12) | Nose displacement is positive toward image right. Turning the head shifts the nose. |
| Relative stance width | D(27,28) / D(11,12) | Ankle separation includes vertical offsets. |

## Consequences

For one to five photos, retain the median and finite observation count independently per metric. A real zero counts. No observations gives a null median and count zero. For eye and shoulder tilt (period 180°), torso tilt, pitch and roll (period 360°), unwrap at the largest circular gap before taking the median and wrap the result back. A tied largest gap gives no unique cut, so the median stays null and the count is preserved. No subject matching occurs across photos.

## Affected files

[Geometry](../../../lib/vision/geometry.ts), [validation](../../../lib/vision/validation.ts), [measurements](../../../lib/vision/measurements.ts), [aggregation](../../../lib/vision/aggregation.ts), [geometry tests](../../../tests/geometry.test.ts) and [measurement tests](../../../tests/measurements.test.ts).
