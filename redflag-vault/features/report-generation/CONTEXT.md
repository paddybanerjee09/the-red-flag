---
id: reports
date: 2026-12-12
status: active
tags: [feature, gemini, validation]
---

# Gemini observations and Wrapped generation

## Context

The [report boundary](../../decisions/2026-12-12-wrapped-report.md) separates image analysis from the final catalog selection. A successful run makes one Gemini call per image and one call for the whole selection.

## Decision

1. Request visible details using the closed 27-feature schema. Reject malformed or duplicate entries. Discard evidence text. For adequate images, keep authored labels for features present at 0.80 visibility or above. A valid response can yield an empty list.
2. Sign each observation list for the current session with HMAC-SHA256. Verify these receipts and validate the quiz and frame fields on the final request. Send Gemini only the age range, zodiac sign, gender, attraction, relationship, frame summaries, observation labels and writing catalog.
3. Require three integers from 0 through 100 for score, getting caught and lavender probability. Validate the type, excuse and partner indexes and the location ID. Reject unexpected fields. The client checks these values again and assembles the [story](../wrapped/CONTEXT.md) from authored copy.

Attraction determines the partner pool. Male and Female select the corresponding pool. Both and Other use the combined pool. The selected partner determines the pronouns in the excuse. Gender selects the Playboy, Playgirl or Player wording.

## Consequences

Use visible motifs for scene selection. If there are no visible objects, use quiz context. Do not infer identity, behaviour, sexuality or relationships from appearance or demographic traits. A missing key, refused request, invalid receipt or incomplete response prevents a new report. There is no random fallback.

## Affected files

`lib/gemini.ts`, `lib/photo/calibration.ts`, `lib/photo/context.ts`, `lib/photo/report.ts`, `lib/photo/service.ts` and `app/story.ts`
