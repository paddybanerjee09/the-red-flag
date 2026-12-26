---
id: custom-roles
date: 2026-12-25
status: accepted
decision_key: wrapped-role-selection
tags: [feature, reports, playback, privacy, testing]
---

# Custom roles and local partner selection

## Context

D99 extends the [contextual report](2026-12-24-contextual-wrapped.md) and [photo references](2026-12-24-wrapped-photo-references.md) in the test harness. It preserved ten cards, the location and excuse catalogs, and the three score results. [Version 2](2026-12-24-candidate-scenes.md) later replaced both scene catalogs with original writing for each partner. Live processing remains disabled.

## Decision

| Owner decision | Mock behavior |
| --- | --- |
| D136, D140 replace the D16 and D99 data boundary. | Include the supplied attraction in the [single mock request](2026-12-25-luna-batch.md). Limit the catalog and schema to the matching partner for Male or Female. Require two complete candidates and a preferred one for Both or Other. |
| D80–D84. Keep all existing titles. Allow new titles for both roles. | Reveal one cheater type on card six and one invented partner on card eight. Stable IDs distinguish six cheater types, twenty male and thirteen female partner entries, including the two versions of The Furry. Never assign the partner role to a bystander. |
| D85–D86. Use the better fit and reserve existing descriptions for weak matches. | Use a new title only when one clear detail or two different supporting details fit better than the catalog. Use original writing for every supported role. Decide weak matches independently without a quota. |
| D88–D90, D95, D100. Keep the writing sharp and tied to the scene. | Limit new titles to 40 Unicode code points and custom lines to 90. Validate up to five photo and detail pairs separately for each field. A paired new title needs two different details in its own list. A repeated detail across photos counts once toward this requirement. |
| D101. Keep the fresh-report requirement. | Saving a different attraction answer retires the report. Keep the files and require fresh permission and a new submission. Cancelling the edit keeps the previous answer and story. |
| D102. Use a puzzle piece for new partner titles. | Preserve the existing symbols for catalog titles. |
| D103, D104. Tighten the spacing for the revealed puzzle and keep the reviewed phone layout. | Reclaim the empty space around joined pieces in portrait screens. Keep the original text sizes, controls and limits. Check the 40-character title and 90-character line together at 390 × 844. |

## Consequences

Each role contains `roleId`, `customTitle`, `customLine`, `match`, `fallbackReason`, `titleCueRefs` and `lineCueRefs`. Each reference contains a one-based photo number and a checked detail from that photo. The shared reference list excludes role fields.

| Match | Title | Description |
| --- | --- | --- |
| New, clear or paired | Null ID, original title and its own sources | Original line and its own sources |
| Catalog, clear or paired | Valid ID in that slot, null custom title, optional title sources | Original line and its own sources |
| Catalog, weak | Valid ID, null custom title and empty sources | Null custom line and empty sources. Require `no_relevant_detail` and use the local catalog line. |

Require a null fallback reason on supported roles. Reject missing or malformed fields, wrong pools, unverified sources and invalid text even for an unused candidate. A failed reply never triggers a catalog fallback or automatic retry.

After validation, Male and Female select their corresponding candidates locally. Both and Other use `partners.best`. Only the selected partner, matching excuse pronouns and related sources join the in-memory story. Reuse that result on replay and in exports. Keep photo labels in playback only. The answer stays visible in the local profile and the chosen partner is visible on relevant exports.

Synthetic tests can verify the source labels and structure. They cannot establish the accuracy of a detector, the fit of a title or the quality of a model’s writing. The live prompt, schema and examples still require owner review.

## Affected files

[Role catalog and parser](../../app/roles.ts), [story](../../app/story.ts), [questionnaire](../../app/questionnaire.tsx), [photo step](../../app/PhotoStep.tsx), [player](../../app/wrapped.tsx), [layout](../../app/wrapped.css), [PNG composer](../../app/sharecard.ts), [report](../../lib/photo/report.ts), [quiz](../../lib/photo/context.ts), [references](../../lib/photo/references.ts) and the age, service, story, reference and browser tests.
