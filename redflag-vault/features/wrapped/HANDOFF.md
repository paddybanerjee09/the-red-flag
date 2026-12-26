---
id: wrapped-handoff
date: 2026-12-25
status: active
tags: [feature, wrapped, handoff]
---

# Wrapped integration handoff

## Context

The [PR #8 player](https://github.com/paddybanerjee09/theredflag/pull/8) follows five questions covering age, gender, attraction, relationship and photos. The app stops at previews or on-device review on loopback. Browser tests simulate the submission and ten-card player flow. See [adult photo eligibility](../../decisions/2026-12-24-adult-photo-eligibility.md) and [playback rules](CONTEXT.md).

## Decision

| File | Responsibility |
| --- | --- |
| `app/questionnaire.tsx` and `app/AgeGate.tsx` | Require a subject age of 18–125 whole years. Ask the uploader to confirm adulthood once per run before opening the picker. Keep the completed story and files in memory. |
| `app/PhotoStep.tsx` | Preview files locally. In tests, obtain permission and approval, run [per-photo review](../../decisions/2026-12-24-photo-selection.md) and require every selected photo before reporting. |
| `app/api/photo/route.ts` | Keep uploads and generation disabled regardless of configured credentials. |
| `lib/photo/service.ts` | In service tests, check the uploader’s declaration and subject’s exact age. Bind a single upload to that exact age and 30-minute session. Check every original, normalized image and selected region before generation. |
| `lib/photo/report.ts` and `lib/photo/reply.ts` | Pair the five exact answers with all approved images and compact cues in [one mock request](../../decisions/2026-12-25-luna-batch.md). Validate observations and all story fields together. |
| `app/story.ts` and `app/roles.ts` | Validate [role IDs, custom titles, lines and sources](../../decisions/2026-12-24-custom-roles.md) for one cheater and one matching partner for Male or Female, or two candidates plus a preference for Both or Other. Select the partner and their complete scene in the browser. Preserve the three score pairs unchanged. |
| `app/scene.ts` and `app/artwork.tsx` | Check [each scene](../../decisions/2026-12-24-candidate-scenes.md) and format quotes and clocks once for playback and export. Zoom into the same generic building and pin for every venue. |
| `lib/photo/references.ts` and `app/PhotoViewer.tsx` | Validate and group [photo references](../../decisions/2026-12-24-wrapped-photo-references.md) for playback. Show only the local file and the relevant details in the paused viewer. |
| `app/wrapped.tsx` and `app/wrapped.css` | Present ten cards, including the single-action Alibi Credibility reveal. Reuse the accepted numbers and lines on replay. |
| `app/endscreen.tsx` and `app/sharecard.ts` | Display the local photos and seven results in order. Compose a cover, one result or the summary. Only the previewed PNG and the website origin are eligible for sharing. |

## Consequences

Dismiss the uploader prompt with Back or Escape to preserve answers. An underage declaration clears the run. Back during an invalid age edit restores the saved profile.

When a saved edit changes age, gender, attraction or relationship, **Update Wrapped** reopens the photo step with the previous files and requires fresh permission. Changing photos also requires a new report. Cancelling a draft preserves the last completed story. After saving a changed answer, reverting the value cannot revive it. Replaying an unchanged report makes no additional requests.

Show the name by default even for self. Include the first photo in the PNG only by opt-in. The in-app profile and photo strip are separate from the share preview. The three Premium categories have labels and placeholder bars only.

Check a complete run on small and large screens with keyboard navigation and reduced motion. Exercise cancellation, profile edits, replay, all three PNG sizes and both privacy controls. Record observed results in the [acceptance log](../../runs/ACCEPTANCE.md).

## Affected files

[Player](../../../app/wrapped.tsx), [end screen](../../../app/endscreen.tsx), [story catalog](../../../app/story.ts) and [photo handoff](../../../app/PhotoStep.tsx)
