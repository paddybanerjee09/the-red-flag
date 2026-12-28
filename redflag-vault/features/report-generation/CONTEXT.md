---
id: reports
date: 2026-12-25
status: active
tags: [feature, reports, validation]
---

# Wrapped generation

## Context

The [private launcher](../../decisions/2026-12-25-repeat-luna.md) can request one count and at most one report per explicit Generate click, within the durable local budget. Require fresh confirmation for each new report. The [private contract](../../decisions/2026-12-26-consumer-stills.md) uses the full reviewed frame, including a local PNG copy when needed. It requests one optional visual detail per photo with framing or brightness for context. The server resolves numeric citations, role matches and clock arithmetic before version 2 validation. The count and generation deadline is 180 seconds combined. Local processing and delivery have separate headroom. See [private launcher](../../decisions/2026-12-25-repeat-luna.md). The ordinary Next route stays disabled. The following [test contract](../../decisions/2026-12-25-luna-batch.md) exercises synthetic images and fixtures. The [offline adapter](../../decisions/2026-12-25-offline-luna-adapter.md) exercises SDK serialization and final usage settlement. A valid charge can still accompany a withheld report.

## Decision

Count and submit the same private schema and medium reasoning setting. The private writer picks a source before writing a line. Its opening score needs one photo or two for a direct comparison. Roles and location payoffs each require one photo. Other private fields accept zero or one. Private prose requires final punctuation. Reject unfinished endings before expanding the response. The alibi can use 60 characters and other prose 160. Never supply a missing ending.

The full observation and arrangement rules below apply to the offline test contract. Both paths share the player and final writing checks.

1. Include the supplied first name, exact age, gender, attraction and relationship. Pair each full oriented image with its number, framing and brightness. Follow the [selection rule](../../decisions/2026-12-25-face-suggestions.md) for group and manual points. Use percentages from the top left for both count and generation. Omit the point for an automatic single selection. Exclude face rectangles, IDs, counts, landmarks and detector cues.
2. Read one ordered observation per image and one report from the same completion. Validate 31 known features, up to five generic custom nouns per photo and the [four spatial relationships](../../decisions/2026-12-25-photo-context.md). Reject duplicated, unknown or malformed entries. Validate even low-confidence rows. Adequate quality and 0.80 confidence are required for a feature, each endpoint and the arrangement on its own. Keep all qualifying objects and the eight strongest arrangements per photo, breaking ties by ascending label. A valid photo can have no props.
3. Request one [contextual report](../../decisions/2026-12-24-contextual-wrapped.md) for the entire set. Require `score`, `caught` and `credibility` as integers from 0 through 100 and `scoreLine`, `caughtLine` and `credibilityLine` as distinct plain-text lines of 1–160 Unicode code points with no links. Require [version 2](../../decisions/2026-12-24-candidate-scenes.md) with separate replies, reactions, read receipts and location scenes for each partner. Reject the former excuse index and location ID. Validate the [cheater type and requested roles](../../decisions/2026-12-24-custom-roles.md). Both the service and browser reject unexpected fields.
4. Require `references` with zero or more [checked sources](../../decisions/2026-12-24-wrapped-photo-references.md). Verify the field, one-based position in the submitted batch and the exact observation, framing or brightness label for that position. Reject repeated entries and more than five details for a field. Use the shared list for the three score lines. Require a nonempty list inside each candidate for its reply, reaction, venue, alibi or payoff. Exclude timestamps. Each role has separate title and line lists checked against that same batch. Only weak catalog matches may reuse a catalog line. They have no sources. The browser groups the verified sources by card, text and photo for playback.

Use the [version 2 writing brief](../../decisions/2026-12-25-luna-writing-prompt.md) with the requested candidate count. The schema constrains the response shape. At runtime both parsers build the same labels before validating citations. No earlier provider pass supplies evidence. These checks cannot establish visual accuracy, writing quality or safety.

Match the catalog, instructions, schema and parser to the supplied answer. Male or Female requires just that matching candidate. Both or Other requires both complete scenes and `partners.best`. Resolve one [story](../wrapped/CONTEXT.md) in the browser. Discard the unused candidate and its sources. Keep the selected candidate’s reply and check-in together. The parser checks the 1–120 minute read interval, pronouns, first-person wording and obvious private details. It cannot verify all real names, venues or scene coherence. Gender selects the Playboy, Playgirl or Player wording.

## Consequences

The [offline rehearsal](../../decisions/2026-12-25-offline-rehearsal.md) runs four cases in sequence and builds a local review page outside Git. A failed automatic check stops the run. Reviewers assess the writing separately.

The [offline comparison](../../decisions/2026-12-25-offline-writing-evaluation.md) sends seven drawings through the mock service and checks nine reports in the browser parser. Check final descriptions, score captions and all five scene fields across every requested candidate for duplicate writing, including weak catalog descriptions. Compare normalized text. Preserve matching catalog titles in separate pools.

Use visible props and staging across the set. Count repeated details once. When props are absent, use the required framing and brightness fields. The three scores describe the scale of the scheme, the conspicuousness of a loose end and the strength of the explanation. Keep profile answers for addressing the subject, relationship context and partner selection. Do not infer identity, behaviour, sexuality or relationships from appearance or demographic traits. A missing test transport, refused request, unsupported reference or incomplete response prevents a new report. Never fill gaps with random values or stock captions. A new analysis can differ. Replaying the accepted result makes no request.

[Isolated writing](../../decisions/2026-12-25-luna-workshop.md) uses the same prompt and schema in Codex and independently checks the known watch location. The standalone gallery uses validated responses from the requested source only. The writing workflow has no production route.

## Affected files

`lib/photo/observations.ts`, `lib/photo/reply.ts`, `lib/photo/calibration.ts`, `lib/photo/context.ts`, `lib/photo/luna-prompt.ts`, `lib/photo/report.ts`, `lib/photo/luna-adapter.ts`, `lib/photo/references.ts`, `lib/photo/service.ts`, `app/story.ts` and `app/scene.ts`, with the role catalog and validation in `app/roles.ts`
