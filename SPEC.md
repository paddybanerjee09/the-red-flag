# The Red Flag specification

## Voice and homepage

Treat the pseudoscience with complete seriousness. Use the dry voice of a research report. Never describe the experience as fictional, speculative or satirical in the interface, generated text, slides, summaries or exports. Let the details carry the humour. Keep the original research proposal in How it works, including the separate mirror-selfie baseline. State data handling accurately.

## Onboarding

Enter a first name and ask six questions in order.

1. Ask “How old is NAME?” using the supplied first name. Require age in whole years.
2. Ask for birth month and day. Accept February 29. Continue reveals the Western zodiac sign with an animated glyph, a Next control and automatic advancement. With reduced motion, present the sign immediately and wait for Next.
3. Ask for gender using Male, Female and Other.
4. Offer Male, Female, Both and Other for attraction, independently of the subject’s gender.
5. Ask about the relationship and play the selected reply. Use the entered name throughout the questions, profile, scenarios and summary. Only selecting “I am NAME” changes references to “you” and “your”, including when revisiting earlier questions.
6. Offer the optional photo edition. Review any observations before the editable profile.

Keep the sound toggle, Back navigation and profile edits. Recalculate the sign whenever the birthday changes. Starting over clears the profile.

## Photo edition

Offer reviewed synthetic samples alongside the file picker. Verify the selected server-owned file against its known digest. Never accept client-provided URLs. Without a key, present labeled reviewed sample observations and allow local previews. With a key, request only observable features from the server. Validate the closed feature schema and display only authored labels and cards. Never infer identity, mental state, character, relationships or fidelity from an image.

Show [the file picker](redflag-vault/features/photo-analysis/CONTEXT.md) immediately. Support one to five still photos. Preview files locally and obtain consent for Google Gemini before submission. Reset consent when the selection changes. Show file validation and analysis progress. On rejection, timeout, refusal or unsupported input, discard the active run and offer another selection or a story without photos. No automatic retry.

## Dating assessment and Wrapped

Choose a setting, reaction and next move. The venue changes the second prompt. Only the three choices and an independent random seed set the Cheater Index. Photo observations remain separate.

For the closing line, POST only the attraction choice and three scenario indices to /api/wrapped. The server maps these to date partner pronouns and anonymous scene text for Google Gemini. Use he/him for Male, she/her for Female and they/them for Both or Other. Keep names, birthdays, images and other profile fields out of this request. Use the local closing line if generation is unavailable.

## Playback and export

Keep the two editions visibly distinct on slides, in the static summary and in PNG exports. Use manual controls, arrows and swipe navigation. Respect reduced motion. Allow replay, poster preview, sharing and reset. Exclude names and source photos from exports. Keep all answers in memory and discard stale work on cancellation.

See the [UI guide](redflag-vault/design/UI_GUIDE.md), [system boundary](redflag-vault/architecture/SYSTEM.md) and [acceptance evidence](redflag-vault/runs/ACCEPTANCE.md).
