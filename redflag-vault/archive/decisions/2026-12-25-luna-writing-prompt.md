---
id: luna-writing-prompt
date: 2026-12-28
status: superseded
superseded_by: ../../decisions/2026-12-29-reviewed-stories.md
decision_key: wrapped-writing-prompt
tags: [feature, reports, writing, testing]
---

# Luna writing instructions for Wrapped

## Context

The original D118 writing brief asked for a continuing investigation. Mixed sets produced unrelated lists and the old 90-character cap could end a sentence before its payoff. [Writing version 2](../../../lib/photo/luna-prompt.ts) revises that brief for both paths. The [player contract](2026-12-24-candidate-scenes.md) remains version 2.

## Decision

Let the researcher give an ordinary explanation the benefit of the doubt. Notice a detail that makes that difficult. End the line there.

- Read the full ordered set. Treat repeated shots as a single motif. Expressions and posture describe visible staging only. For sparse inputs, use framing and lighting. Keep imagined events in the story and never present them as observed details.
- Choose three whole numbers from 0 through 100 for the operation's ambition, the difficulty of concealing it and the strength of the alibi. The numbers can diverge. Exclude fixed weights, random draws, object tables and questionnaire scores. Keep the same dry delivery at every score.
- Make the line specific to the scene. Vary the delivery, put the payoff late and direct the roast at invented decisions. Protect bystanders and private details. Keep the sample reports out of the prompt and fallback catalog.
- Use independent observations for the opener, getting caught and type. Keep the reply, reaction, venue, alibi and partner in one everyday situation. When [two candidates](../../decisions/2026-12-25-luna-batch.md) are requested, use a shared premise so the same credibility card works for either.
- Keep [role sources and weak matches](../../decisions/2026-12-24-custom-roles.md) in rehearsal and [checked photo labels](../../decisions/2026-12-24-wrapped-photo-references.md) in playback. The private format picks the source before the line. Only the opening score can compare two photos. Each role and check-in payoff uses one. Pure dialogue can have none.
- Allow 160 Unicode code points for prose and 60 for the alibi. Nudge the writer toward short complete sentences. Check sentence endings in private prose before expansion. Keep phrase fields separate. Reject incomplete responses without retries, truncation or substitute lines.

## Consequences

The private launcher uses medium reasoning effort with the same model, 8,192-token limit, no tools, standard service tier and one generation attempt. Count the same settings before sending. High effort left two reports incomplete in review. The [offline request](../../decisions/2026-12-25-luna-batch.md) retains low effort for comparison with its fixtures.

The [single mock request](../../decisions/2026-12-25-luna-batch.md) carries the instructions separately from the five supplied questionnaire fields, eligible catalog, vocabulary and numbered full images with their visible cues. The same reply supplies observations and the report. [D123–D129](../../decisions/2026-12-25-photo-context.md) govern tight crops, arrangements and repetition. Custom object labels and their relationships must pass the same visibility checks before use.

The [reply](../../../tests/reply.test.ts) and [compact tests](../../../tests/compact.test.ts) pin the shared wording and check candidate and citation rules. Review deliberate wording changes before updating the snapshot. Test fixtures supply replies, so passing checks establish request content and validation only. Only manual review can assess the humour and whether the observations fit the photos. See [aggregate checks](../../runs/ACCEPTANCE.md). The production route stays preview-only.

## Affected files

[Prompt](../../../lib/photo/luna-prompt.ts), [report request](../../../lib/photo/report.ts), [service tests](../../../tests/service.test.ts) and [report context](../../features/report-generation/CONTEXT.md)
