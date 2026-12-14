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

1. Request visible details using the closed 74-feature schema. It covers how the photo was taken, visible posture, clothing, setting, props and other people in frame. Describe posture as body position only, never as an attitude. Reject malformed or duplicate entries. Discard evidence text. For adequate images, keep authored labels for features present at 0.65 visibility or above. A valid response can yield an empty list.
2. Sign each observation list for the current session with HMAC-SHA256. Verify these receipts and validate the quiz and frame fields on the final request. Send Gemini only the age range, zodiac sign, gender, attraction, relationship, frame summaries, observation labels and writing catalog.
3. The photos carry the signal. The final request includes an authored rubric that gives every label fixed effects on score, getting caught and lavender probability. The model starts from 50, 45 and 30, applies each distinct label once, clamps to 2 through 98 and lets the quiz move a value by at most 5. It selects type, excuse and partner from lists shuffled for each request, and the server maps the indexes back to the authored order, so list position never decides a pick. Require three integers from 0 through 100 for score, getting caught and lavender probability. Validate the type, excuse and partner indexes and the location ID. Reject unexpected fields. The client checks these values again and assembles the [story](../wrapped/CONTEXT.md) from authored copy.

Attraction determines the partner pool. Male and Female select the corresponding pool. Both and Other use the combined pool. The selected partner determines the pronouns in the excuse. Gender selects the Playboy, Playgirl or Player wording.

## Consequences

Use visible motifs for scene selection. If there are no visible objects, use quiz context. Do not infer identity, behaviour, sexuality or relationships from appearance or demographic traits. A missing key, refused request, invalid receipt or incomplete response prevents a new report. There is no random fallback.

The default model is `gemma-4-31b-it` on the Gemini API, chosen for its free-tier rate limits. It supports system instructions, JSON schema output and images. Send `thinkingLevel: MINIMAL` to every Gemma 4 model; other levels are rejected, and without it the model writes long reasoning first. Gemma treats the response schema as a suggestion and can wrap the object in a code fence or prose, so the server parses the outermost object and the strict validators still check every field. `gemma-4-26b-a4b-it` answered a photo request in about 3 seconds when 31B took 48 seconds or returned 503.

## Affected files

`lib/gemini.ts`, `lib/photo/calibration.ts`, `lib/photo/context.ts`, `lib/photo/report.ts`, `lib/photo/service.ts` and `app/story.ts`
