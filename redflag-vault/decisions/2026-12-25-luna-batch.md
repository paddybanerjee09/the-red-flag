---
id: luna-batch
date: 2026-12-29
status: accepted
decision_key: wrapped-luna-batch
tags: [feature, reports, privacy, testing]
---

# One reviewed batch and ordered observations

## Context

D130–D146 introduced the local mock. The ordinary application offers previews and local checks only. The [private launcher](2026-12-29-private-limits.md) shares the ordered input contract and has separate transfer and spending controls.

## Decision

| Decision | Approved behavior |
| --- | --- |
| D131, D135–D137 | Include all five supplied questionnaire values in the simulated request. Use the first name, exact age in years, gender, attraction and relationship. Keep the uploader declaration with the eligibility check. This replaces the previous age grouping and local-only attraction rules. |
| D133–D134 | Submit one bounded, ordered batch after review. Preserve full frames. Send each approved normalized image beside its number, framing and brightness. As amended by [D277](2026-12-25-face-suggestions.md), include a point for group or manual selections. Exclude face boxes, landmarks, temporary IDs, filenames and credentials from model input. |
| D132, D138 | Complete the applicable consent and selection checks before dispatch. Require one ordered observation per frame in the draft. Verify the branch and citations before the text-only editor. |
| D139, D141–D143 | Preserve detail specific to these photos without identifying anyone. The [older structured checks](2026-12-25-photo-context.md) remain isolated calibration tests. The reviewed writer uses plain observations. |
| D140 | Only for a high score, request one matching partner without a winner field for Male or Female. For Both or Other require two complete candidates and a preferred one. Match the schema, prompt and both validators to that choice. |
| D144 | As amended by [D269](2026-12-25-personal-luna.md), allow one to five reviewed files up to 12 MiB each. Enforce a separate 60 MiB aggregate cap for normalized PNGs. Reject overflow without resizing or storing files. |
| D145 | Simulate specialist checks of every original and the corresponding normalized PNGs. Complete those before general screening and independent face checks. Require a matching stage, kind, photo number, byte digest and affirmative verdict. Failures, timeouts, uncertainty and mismatches stop the batch. A simulated escalation also stops the batch and triggers a restricted test callback with no arguments. No external notice is sent. |
| D146 | Use the [current writer and editor settings](2026-12-29-private-limits.md). Keep storage, tools and retries off. Reject refusals, incomplete responses and malformed results. |

## Consequences

A batch includes a 4-byte manifest length, a UTF-8 manifest of at most 28 KiB and concatenated original files. Each selection entry fits within 4 KiB. Check each entry’s position, temporary ID, frame, region or point, MIME type, length and digest against the upload. A session approval permits one submission at the verified exact age. File digests establish internal pairing. The sender can still supply inaccurate metadata.

The 60 MiB cap applies to the combined normalized bytes. Base64 encoding that volume alone takes 80 MiB before the rest of the request. Originals, decoding and temporary copies take additional memory. The mock cannot establish real hosting limits or token usage.

[Reviewed stories](2026-12-29-reviewed-stories.md) retain each line’s source references through editing. Checking the photo number cannot prove what was visible.

The [application route](../../app/api/photo/route.ts) has no transport. Service tests inject screening results, face regions and structured replies. Browser tests intercept the local route and use synthetic images. D145 remains test-only under the [initial release plan](2026-12-25-initial-screening-scope.md). Review incident response, disclosures, retention, shared limits, infrastructure and cost before any public release.

## Affected files

[Batch](../../lib/photo/batch.ts), [service](../../lib/photo/service.ts), [request](../../lib/photo/report.ts), [observations](../../lib/photo/observations.ts), [reply](../../lib/photo/reply.ts), [story](../../app/story.ts) and [report contract](../features/report-generation/CONTEXT.md).
