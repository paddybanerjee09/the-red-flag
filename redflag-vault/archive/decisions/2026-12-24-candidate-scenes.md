---
id: candidate-scenes
date: 2026-12-25
status: superseded
superseded_by: ../../decisions/2026-12-29-reviewed-stories.md
decision_key: wrapped-candidate-scenes
tags: [feature, reports, playback, privacy, testing]
---

# Candidate scenes and read receipts

## Context

D105–D117 extend the [role mock](../../decisions/2026-12-24-custom-roles.md). The ten-card sequence and local partner selection remain. The app only previews photos. Automated tests exercise the simulated version 2 response without a live generator.

## Decision

| Decision | Rules for the mock |
| --- | --- |
| D105 | Keep “who was that??” and a first-person reply in both profile modes. Write a sharp, deadpan reaction and payoff. Occasional mild profanity is allowed. |
| D106, D110 | Require version 2. One response supplies the three shared score pairs, cheater type, the [D140 candidate set](../../decisions/2026-12-25-luna-batch.md). Give each partner an independent scene in that same response. Remove the old excuse index, location ID and fixed times. |
| D107 | Require two 24-hour clocks in `HH:MM` format. Read time follows check-in by 1–120 minutes inclusive, allowing a midnight crossing. Format both locally with a 12-hour clock. |
| D108 | Keep the existing illustrated map zoom, one generic building and a pin. No location lookup, coordinates from the generator or venue list. |
| D109 | Accept 1–90 Unicode code points each for the reply, reaction and payoff, 1–48 for the venue and 1–36 for the alibi. Require every field. Reject either incomplete candidate without a replacement or automatic retry. |
| D111 | Each candidate must cite at least one checked detail for the writing, even when the role already cites a source. Allow up to five distinct photo/detail pairs per field. Omit both times from source targets. Merge equal photo sets on a card and keep partial sets separate. |
| D112 | Show the reaction under the chat and the payoff under the ticket in portrait. Keep the landscape split view and let long content scroll between controls. Include the selected details in the end list and individual exports. Preserve compact summaries and sharing defaults. |
| D113, D114 | Receive unquoted text. The app supplies quotes and clock punctuation. Check for first-person language, conflicting pronouns, repeated lines, unsafe formatting and obvious private details. Keep live access off. |
| D115 | Fade the decorative portrait when the reply appears so it cannot obscure the reaction. Keep the pre-reveal artwork and original photo viewer. |
| D116 | Shorten the map in portrait only after the zoom finishes. Keep all text and source controls accessible by scrolling. |
| D117 | Keep the reviewed chat, revealed map and scrollable ticket layouts. The synthetic examples are test fixtures only. |

## Consequences

Each candidate contains `role`, `excuse`, `scene` and `references`. The reply uses `firstPersonText`, `readTime` and `reactionLine`. The ticket uses `venue`, `time`, `alibi` and `line`. Its reference targets are `excuse`, `reactionLine`, `venue`, `alibi` and `sceneLine`. Only the three score lines can use the shared reference list. Role title and line lists stay in their role.

Validate every requested candidate on the simulated service and in the browser. D136 includes the supplied attraction in the request. The chosen partner, scene, reply and their sources enter playback together. Any other candidate stays out of the completed story. Reuse the accepted report on replay and local export. Keep source buttons in playback only.

The parser checks structure, matching detail labels, timing and limited text patterns. It cannot verify whether a scene is plausible or identify every real person, private detail, venue or harmful claim. Real generation, safety evaluation, prompt approval and release review are separate work.

## Affected files

[Scene parser and formatting](../../../app/scene.ts), [roles](../../../app/roles.ts), [story](../../../app/story.ts), [report instructions](../../../lib/photo/report.ts), [references](../../../lib/photo/references.ts), [player](../../../app/wrapped.tsx), [map](../../../app/artwork.tsx), [styles](../../../app/wrapped.css), [PNG composer](../../../app/sharecard.ts) and the service, story, reference and browser tests.
