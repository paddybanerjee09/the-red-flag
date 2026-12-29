---
id: reports
date: 2026-12-29
status: active
tags: [feature, reports, validation, evaluation]
---

# Wrapped generation

## Context

The ordinary app stops at local review. See [system boundaries](../../architecture/SYSTEM.md). One deliberate private Generate action admits one [reviewed story](../../decisions/2026-12-29-reviewed-stories.md) under the [shared limits](../../decisions/2026-12-29-private-limits.md). Follow [local setup](../../workflows/LOCAL_SETUP.md) to run it.

## Decision

Use [request builders](../../../lib/photo/report.ts) for both rehearsal and private generation. Validate the questionnaire and ordered selections. Give the writer the full normalized images with framing, brightness and supported point information. Supply no paths, detector scores, boxes, file names or answer labels. Keep user text in the data message.

- [Schema and validator](../../../lib/photo/reply.ts) enforce ordered observations and one score-consistent version 3 story. [Writing checks](../../../lib/photo/references.ts) include complete endings, unique and bounded references, supported tokens, party count and chart consistency. Reject old replies and mixed fields.
- [Editor](../../../lib/photo/editor.ts) supplies only named text replacements to a validated draft. Reject unknown or duplicate fields, changed digits, bad title lengths, empty substitutions and unsuccessful revalidation. Omitted fields stay byte-identical. [Writer conversion](../../../lib/photo/wire.ts) shares only the excuse, time, reaction and alibi. Revalidate both alternatives after a shared edit.
- [Transport](../../../lib/photo/personal-luna.ts) checks the exact requests, finite deadline, response size, model, tier and usage. Preserve the reservation if cost cannot be verified. A failed editor withholds the report. [Browser presentation](../wrapped/HANDOFF.md) uses a single approved story.

## Consequences

### Private folder evaluation

Use [inventory](../../../evaluation/inventory.mjs) and [preparation](../../../evaluation/prepare.mjs) before spending. One directory represents one case. Sort photographs numerically within each group. Sort cases by content digest. Optional review.json supplies profile and points. Otherwise use Avery, age 30, Other, Both, Self consistently. A private digest-keyed marker map may supply normalized coordinates or flag an unresolved image. Never select a bystander by default. Keep an unresolved group out of both partitions.

Use the same browser picker, local worker, reviewed manifest and server normalization as the app. For an offline folder check, give the local detector 25 seconds within a 30-second check, leaving the 5-second interactive worker deadline unchanged. If a technical failure changes the split, block dispatch and resolve it locally. Never substitute the new split. Quarantine duplicate or near-duplicate frames using exact bytes and a conservative whole-frame luminance comparison. Similarity is a screening heuristic and can miss a duplicate or flag a different scene. Do not compare identities.

Reserve about one fifth per class if each has at least two usable people. Keep all photos of one person together. The job ID covers original digests, markers and profile. A separate approval ID binds the eligible partition, labels and reviewed frames before dispatch, excluding ephemeral photo IDs. The project grant and attempt ledger use the same job ID throughout. Only the evaluator joins expected labels to locked scores. Freeze prompts before the single holdout. Keep development rounds in order, with a different prompt per revision. A started round is locked against automatic repeats. The private journal writes each start before dispatch and each result before rendering. Explicit resume skips all prior starts, preserves their costs and requires unchanged prompts, contract and split. Keep allocation for all remaining final cases.

After the holdout closes, the [round selector](../../../evaluation/checkpoints.mjs) allows up to three distinct follow-up revisions using development cases only. The optional first probe is a fixed prefix in the original order. Preserve the split, grant, job and cumulative limits. Never reopen the holdout. A separate one-time ceiling comparison requires all three completed revisions and the original four-case development probe. It uses that same prefix and a different frozen contract. Permit up to two subsequent bounded increases only when the preceding sealed comparison records a verified token-limit stop. A network interruption, refusal or score mismatch cannot trigger an increase. All follow-up results are exploratory. Describe completion separately from agreement on completed reports. A missing branch on an incomplete writer cannot be inferred from the expected label.

Use local private player files for human checks without expected labels. Never commit imagery, raw replies, a plan ID, individual results or selections. Report both class denominators, medians, ranges, confusion matrix, balanced accuracy on completed labelled cases and separate failure counts. Record usage and conservative local charge estimates separately from invoices. Synthetic SDK requests and offline player demonstrations exercise mechanics only.

## Affected files

[Writer](../../../lib/photo/luna-prompt.ts), [service](../../../lib/photo/service.ts), [evaluation command](../../../evaluation/run.mjs), [label-blinding tests](../../../tests/evaluation.test.mjs) and [offline rehearsal](../../../tests/luna-rehearsal.ts).
