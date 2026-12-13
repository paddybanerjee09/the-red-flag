---
id: wrapped-handoff
date: 2026-12-12
status: active
tags: [feature, wrapped, handoff]
---

# Wrapped integration handoff

## Context

The [PR #8 player](https://github.com/paddybanerjee09/theredflag/pull/8) follows the six-question flow from main. Photo submission is the final question. See the [report decision](../../decisions/2026-12-12-wrapped-report.md) and [playback rules](CONTEXT.md).

## Decision

| File | Responsibility |
| --- | --- |
| `app/questionnaire.tsx` | Collect answers, prepare the quiz summary and keep the completed story and files in memory. |
| `app/PhotoStep.tsx` | Obtain permission, run MediaPipe, collect signed Gemini observations and request one report. |
| `lib/photo/report.ts` | Verify session receipts, assemble the Gemini request and validate the selections. |
| `app/story.ts` | Define the catalog, allowed selections, score bands, authored copy and locked Premium categories. |
| `app/wrapped.tsx` and `app/wrapped.css` | Present ten cards and control reveal, navigation and replay. |
| `app/endscreen.tsx` and `app/sharecard.ts` | Display the local photos and seven results in order. Compose a cover, one result or the summary. Only the previewed PNG and the website origin are eligible for sharing. |

## Consequences

When editing a profile changes the age range, zodiac sign, gender, attraction or relationship, **Update Wrapped** reopens the photo step with the previous files and requires fresh permission. Changing photos also requires a new report. Cancelling a replacement preserves the last completed story. Replaying an unchanged report makes no additional requests.

Show the name by default even for self. Include the first photo in the PNG only by opt-in. The in-app profile and photo strip are separate from the share preview. The three Premium categories have labels and placeholder bars only.

Check a complete run on small and large screens with keyboard navigation and reduced motion. Exercise cancellation, profile edits, replay, all three PNG sizes and both privacy controls. Record observed results in the [acceptance log](../../runs/ACCEPTANCE.md).

## Affected files

[Player](../../../app/wrapped.tsx), [end screen](../../../app/endscreen.tsx), [story catalog](../../../app/story.ts) and [photo handoff](../../../app/PhotoStep.tsx)
