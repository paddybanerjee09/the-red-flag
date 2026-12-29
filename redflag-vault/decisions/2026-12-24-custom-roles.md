---
id: custom-roles
date: 2026-12-29
status: accepted
decision_key: wrapped-role-selection
tags: [feature, reports, playback, privacy, testing]
---

# Custom roles and local partner selection

## Context

D99, D101, D136 and D140 preserve original writing, local candidate selection and a fresh submission after changing attraction. The [reviewed story](2026-12-29-reviewed-stories.md) replaces the older match categories and the [version 2 scenes](../archive/decisions/2026-12-24-candidate-scenes.md).

## Decision

- Give both paths a contextual archetype with a title of up to 40 Unicode code points and an original cited line. Use a more specific title when the catalog misses. Never substitute stock prose after a failed reply.
- Only the high path includes partner candidates. Request one male candidate for Male, one female candidate for Female, or both complete candidates and a preferred one for Both or Other. Validate every requested candidate before keeping the selected one locally.
- Give each candidate a first-person excuse, read receipt, reaction, alibi, two clues and an anonymous partner with a callback. Draw inspiration from a visible role in a group or invent a complementary character. Never identify a bystander, infer their sexuality or claim to have observed an affair.
- Keep the selected candidate and its references together in playback and exports. The other candidate supplies no text or photos. The low path carries no partner fields.

## Consequences

Saving a changed attraction answer retires the report. Keep the files and require fresh permission before a new submission. Cancelling the edit restores the original answers and story.

## Affected files

[Candidate pools](../../app/scene.ts), [titles](../../app/roles.ts), [story](../../app/story.ts), [questionnaire](../../app/questionnaire.tsx), [reply](../../lib/photo/reply.ts) and [story tests](../../tests/story.test.ts).
