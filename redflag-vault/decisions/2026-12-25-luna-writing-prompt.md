---
id: luna-writing-prompt
date: 2026-12-25
status: accepted
decision_key: wrapped-writing-prompt
tags: [feature, reports, writing, testing]
---

# Luna writing instructions for the report mock

## Context

The owner approved the revised D118 instructions for local tests. The [prompt source](../../lib/photo/luna-prompt.ts) contains the six writing sections and a separate set of output requirements. The writing has its own version. The [response schema](2026-12-24-candidate-scenes.md) stays at version 2.

## Decision

Use the owner's revisions to reading the photographs, generating the three scores and writing the roast. Keep the reviewed voice, role and story sections.

- Read the full ordered set. Treat repeated shots as a single motif. Expressions and posture describe visible staging only. For sparse inputs, use framing and lighting. Keep imagined events in the story and never present them as observed details.
- Choose three whole numbers from 0 through 100 for the operation's ambition, the difficulty of concealing it and the strength of the alibi. The numbers can diverge. Exclude fixed weights, random draws, object tables and questionnaire scores. Keep the same intensity at every score.
- Make the line specific to the scene. Vary the delivery, put the payoff late and direct the roast at invented decisions. Protect bystanders and private details. Keep the sample reports out of the prompt and fallback catalog.
- Keep [role sources and weak matches](2026-12-24-custom-roles.md) and [checked photo labels](2026-12-24-wrapped-photo-references.md). [D140](2026-12-25-luna-batch.md) adapts the two candidate-count instructions when the request calls for a single partner. Keep the reviewed six sections for the two-candidate path.

## Consequences

The [single mock request](2026-12-25-luna-batch.md) carries the instructions separately from the five supplied questionnaire fields, eligible catalog, vocabulary and numbered full images with their visible cues. The same reply supplies observations and the report. [D123–D129](2026-12-25-photo-context.md) govern tight crops, arrangements and repetition. Custom object labels and their relationships must pass the same visibility checks before use.

The [reply](../../tests/reply.test.ts) and [service tests](../../tests/service.test.ts) pin the approved wording and inspect the mock request. Review deliberate wording changes before updating the snapshot. Test fixtures supply replies, so passing checks establish request content and validation only. Writing quality, fidelity to photographic details and safety still need evaluation before any live use. The production route stays preview-only.

## Affected files

[Prompt](../../lib/photo/luna-prompt.ts), [report request](../../lib/photo/report.ts), [service tests](../../tests/service.test.ts) and [report context](../features/report-generation/CONTEXT.md)
