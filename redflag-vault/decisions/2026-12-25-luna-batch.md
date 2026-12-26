---
id: luna-batch
date: 2026-12-25
status: accepted
decision_key: wrapped-luna-batch
tags: [feature, reports, privacy, testing]
---

# Single Luna request and photo observations

## Context

D130–D146 cover the local mock only. The standard application supports previews. No provider credentials, real uploads, live inference or spending are approved.

## Decision

| Decision | Approved behavior |
| --- | --- |
| D131, D135–D137 | Include all five supplied questionnaire values in the simulated request. Use the first name, exact age in years, gender, attraction and relationship. Keep the uploader declaration with the eligibility check. This replaces the previous age grouping and local-only attraction rules. |
| D133–D134 | Submit one bounded, ordered batch after review. Preserve full frames. Send each approved normalized image beside its number, framing, brightness, visible expression and available pose. Keep face locations, counts, raw landmarks, missing-pose reasons, temporary IDs, file names and service credentials out of the model request. |
| D132, D138 | Complete all safety and selection checks before the single simulated request. Return one ordered observation set and the full version 2 report together. Check citations against those observations and the original framing and light. |
| D139, D141–D143 | Allow up to five distinct custom physical objects per photo in addition to the existing vocabulary. Require one to four words, at most 32 characters, a photo-scoped ID and a confidence value. Reject malformed or identifying evidence even at low confidence. Validate both endpoints and the spatial relationship on that photo. Withhold any report citing a detail that did not qualify. |
| D140 | Request one matching partner without a winner field for Male or Female. For Both or Other require two complete candidates and a preferred one. Match the catalog, schema, prompt and both validators to that choice. |
| D144 | As amended by [D269](2026-12-25-personal-luna.md), allow one to five original files up to 12 MiB each. Enforce a separate 60 MiB aggregate cap for normalized PNGs. Reject overflow without resizing or storing files. |
| D145 | Simulate specialist checks of every original and the corresponding normalized PNGs. Complete those before general screening and independent face checks. Require a matching stage, kind, photo number, byte digest and affirmative verdict. Failures, timeouts, uncertainty and mismatches stop the batch. A simulated escalation also stops the batch and triggers a restricted test callback with no arguments. No external notice is sent. |
| D146 | Use `gpt-6-luna`, low reasoning effort, 8,192 output tokens, `store: false`, no tools and no retries. Reject refusals, incomplete responses and malformed results. Tests inspect the request shape only. |

## Consequences

A batch includes a 4-byte manifest length, a UTF-8 manifest of at most 28 KiB and concatenated original files. Each selection entry fits within 4 KiB. Check each entry’s position, temporary ID, frame, region, MIME type, length and digest against the upload. A session approval permits one submission at the verified exact age. File digests establish internal pairing. The sender can still supply inaccurate metadata.

The 60 MiB cap applies to the combined normalized bytes. Base64 encoding that volume alone takes 80 MiB before the rest of the request. Originals, decoding and temporary copies take additional memory. The mock cannot establish real hosting limits or token usage.

The mock uses the [existing confidence and arrangement rules](2026-12-25-photo-context.md). For example, a cake topper on a pizza box requires the two labels and the “on” relationship to qualify on that same photo. Unsupported details drop out of the citation set. Neither consistency checks nor label filters verify that an object was visible or catch every identifying name or brand.

The [application route](../../app/api/photo/route.ts) has no transport. Service tests inject screening results, face regions and structured replies. Browser tests intercept the local route and use synthetic images. D145 remains test-only under the [initial release plan](2026-12-25-initial-screening-scope.md). Review incident response, disclosures, retention, shared limits, infrastructure and cost before any live use.

## Affected files

[Batch](../../lib/photo/batch.ts), [service](../../lib/photo/service.ts), [request](../../lib/photo/report.ts), [observations](../../lib/photo/observations.ts), [reply](../../lib/photo/reply.ts), [story](../../app/story.ts) and [report contract](../features/report-generation/CONTEXT.md).
