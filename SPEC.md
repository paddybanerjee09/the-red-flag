# The Red Flag specification

## Onboarding

Enter a fictional character’s name. Ask age, gender and relationship, keeping the existing animated replies, sound toggle and back navigation. Offer an optional photo edition at question four. On confirmation, show visual observations immediately before the editable profile. The story-only path needs no photo, account or external service.

## Photo edition

Use reviewed synthetic demos by default. Verify the selected server-owned file against its known digest. Never accept client-provided URLs. Without a key, present labeled reviewed observations. With a key, request only observable features from the server. Validate the closed feature schema and display only authored labels and cards. Never infer identity, mental state, character, relationships or fidelity from an image.

Keep arbitrary uploads disabled until the [safety gates](redflag-vault/features/photo-analysis/CONTEXT.md) are provisioned. Check consent before file selection. Support one to five still photos in the provisioned picker. Show validation, safety and analysis progress. On rejection, timeout, refusal or unsupported input, discard the active run and offer another selection or a story without photos. No automatic retry.

## Fictional storyline

Choose the setting, reaction and next move for a fictional date. The setting changes the second prompt. Only those choices and an independently generated random seed set game points and story text. Changing a photo cannot change the game. Changing choices cannot affect observations.

## Playback and export

Keep the two editions visibly distinct on slides, in the static summary and in PNG exports. Use manual controls, arrows and swipe navigation. Respect reduced motion. Allow replay, poster preview, sharing and reset. Exclude names and source photos from exports. Keep all answers in memory and discard stale work on cancellation.

See the [UI guide](redflag-vault/design/UI_GUIDE.md), [system boundary](redflag-vault/architecture/SYSTEM.md) and [acceptance evidence](redflag-vault/runs/ACCEPTANCE.md).
