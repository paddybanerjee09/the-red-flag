---
id: reviewed-stories
date: 2026-12-29
status: accepted
decision_key: reviewed-stories
tags: [feature, reports, writing, playback, evaluation]
---

# Reviewed stories and score direction

## Context

Earlier guidance asked how ambitious a plan was and required the same scene for everyone. The revised question asks how likely someone is to cheat. Existing scores cannot be reinterpreted. The prototype evaluates creative direction. It cannot establish anyone's conduct.

## Decision

Use version 3 in the private service, simulated requests, saved synthetic examples and browser. The writer returns one ordered observation per frame, then one closed branch. Scores 0–49 take the low path. Scores 50–100 take the high path. Require the matching branch and reject mixed fields. Remove the venue, check-in, pin, puzzle and fixed card count everywhere.

Retire the local Report a problem form. Keep file replacement and permission recovery on the photo screen.

Each line carries one or two different photo positions from the reviewed batch. Tie a title to its line. Observations describe visible details. Story beats may extrapolate. Reuse a motif for a new payoff. Name and possessive placeholders are inert and resolved once by the shared presenter. Do not insert questionnaire values into executable content or instructions. First-person dialogue stays in the original voice.

The editor is a second independent generation. It sees a valid draft, observations, sources and questionnaire. Give it an allowlist of text fields specific to the draft. Accept an empty edit list. Preserve all other words and data. Validate the whole reply again on the server, then in the browser. Never publish a rejected or unreviewed draft. Use [private limits](2026-12-29-private-limits.md) for counts, timing and settlement.

Use the [actual results](../../app/results.ts) for navigation, transcript and share eligibility. No hidden answers on a cover. No unrelated submitted photos. A reduced-motion reveal ends on the same accepted values. See [playback](../features/wrapped/CONTEXT.md) and [design](../design/UI_GUIDE.md).

## Consequences

- High stories keep the exact message, read time, reaction, giveaway, caught odds, alibi, credibility, type and a two-clue mystery. Require precisely the candidate pools selected by attraction. Bind the winning partner's own text and citations together.
- Low stories briefly congratulate, then show the two bars, guest list, archetype, obstacles and demand. Require distinct integer-share obstacles totalling 100. Moral conviction has 5–15 points. The demand caption supplies the final marker's cited image.
- Review logic, clarity, continuity, personalization and humour with the labels hidden. Structural checks cannot judge factual visual support or comedic quality. Record only aggregate outcomes. The old ambition metric is unsuitable as a baseline for the new creative task.

### Writing and privacy checks

Early development reviews showed repetitive introductory narration and explanations about absence of proof. Separate the character's opportunity and intent from discretion, test both comic readings and start with the actual payoff. The editor may repair interface narration. Withhold explicit stage directions that survive review. No individual photos or replies belong in the examples.

Check observations, labels, dialogue and titles for contact numbers, coordinates, address formats and distinctive name components, including unselected candidates. Reject pre-quoted dialogue. These are format safeguards with language and ambiguity limitations. They cannot establish visual truth or recognize all private details.

The high path uses a single message thread. The writer supplies that setup once alongside the alternatives. The editor can revise a shared line once. [Conversion](../../lib/photo/wire.ts) checks the exact wire format, copies the setup into each candidate for version 3 validation and refuses to collapse different setups. This removes three redundant cited lines and a second time from a two-pool request. Each pool keeps its own two clues, role, punchline and sources. The alibi adds a detail to the excuse already displayed. Retain the check for duplicate visible lines.

Allow a complete sentence to end with a preposition. Still reject cut-off conjunctions, missing sentence endings, unsafe text and broken references. A withheld result has a stage and a bounded reason code when available. Accept field identifiers only from the contract. Count visible message bytes and whitespace on incomplete replies without keeping their content. Keep both passes, reasoning effort, output ceilings and no automatic retries.

Two incomplete writer messages contained more than 97% whitespace by byte count. Ask for one minified object and put the disjoint branch enum first so the writer chooses a single shape before the score. Keep the numeric ranges and final checks unchanged. The measurements identify the symptom. They cannot isolate a model or decoder cause.

Give the editor its own review task. Flag clues that literally repeat their own partner title, ignoring an initial article, case and punctuation. Include only the affected field keys in the optional editor hint. Check both pools again before playback. A surviving literal spoiler withholds the report. This check does not catch a paraphrase. Review the slip and how it is noticed separately. Reusing one detail requires a different consequence.

## Affected files

[Contract](../../lib/photo/reply.ts), [editor](../../lib/photo/editor.ts), [prompts](../../lib/photo/luna-prompt.ts), [references](../../lib/photo/references.ts), [presenter](../../app/story.ts), [playback](../features/wrapped/HANDOFF.md), [evaluation](../../evaluation/run.mjs) and [checks](../runs/ACCEPTANCE.md).
