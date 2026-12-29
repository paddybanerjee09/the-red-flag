---
id: wrapped
date: 2026-12-29
status: active
tags: [feature, playback]
---

# Wrapped playback and accessibility

## Context

The ordinary app stops at photo preview or local review. A reviewed version 3 [report](../report-generation/CONTEXT.md) supplies the private player with the quiz, ordered observations and one selected story. Browser tests intercept synthetic submissions locally. The offline rehearsal mounts the same player in file mode.

## Decision

Open on the Cheater Score question. A prediction never changes the score. Derive navigation, results, citations and PNG rows from the same ordered results.

- From 50 through 100, open the censored excuse, inspect the giveaway before the odds, test the exact excuse and alibi, turn the type card, then uncover a second clue and the chosen partner.
- From 0 through 49, hold the congratulations for about two seconds. Compare willingness and opportunity, check the high school guest list, turn the archetype card, inspect the obstacles and close the market. The final demand point follows the chart with its own cited photo.
- Finish on a branch-specific summary with Replay, Share and See everything. The transcript includes all accompanying lines and the profile. Edit profile returns to onboarding. Changes that invalidate the report require another deliberate submission.

Use Next, Previous, tap, swipe, Space and arrow keys. Hold the background or press Pause to suspend the reveal. The reduced-motion path skips animation after each deliberate action. Returning to an answered card restores the answer. Replay clears predictions and interactions without generating another report. Escape closes an open dialog before leaving playback.

Show only photos referenced by the visible writing. For comparisons, show both images together. Expand a photo to inspect the full frame and its checked detail. Pause through the modal and restore focus on close. Keep photos off backgrounds, the summary and the end screen.

## Consequences

Share stays at top right. An unanswered card shares a cover. A complete answer shares the corresponding result. The final poster and transcript offer a summary. Sharing never includes future results. Resolve name tokens using the same renderer before drawing, including the hidden-name variant. Offer only cited photos by opt-in. Keep the warning and all settings outside the exported image. The preview, device share and download use the same local PNG blob. Site links contain only the origin. File-mode review offers downloads without links or native sharing.

## Affected files

[Player](../../../app/wrapped.tsx), [charts](../../../app/StoryCharts.tsx), [results](../../../app/results.ts), [viewer](../../../app/PhotoViewer.tsx), [transcript and composer](../../../app/endscreen.tsx) and [PNG layout](../../../app/sharecard.ts)
