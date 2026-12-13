# The Red Flag specification

## Voice and homepage

Treat the pseudoscience with complete seriousness. Use the dry voice of a research report. Never describe the experience as fictional, speculative or satirical in the interface, generated text, slides, summaries or exports. Let the details carry the humour. Keep the original research proposal in How it works, including the separate mirror-selfie baseline. State data handling accurately.

## Onboarding

Enter a first name and ask six questions in order.

1. Ask “How old is NAME?” using the supplied first name. Require age in whole years.
2. Ask for birth month and day. Accept February 29. Continue reveals the Western zodiac sign with an animated glyph, a Next control and automatic advancement. With reduced motion, present the sign immediately and wait for Next.
3. Ask for gender using Male, Female and Other.
4. Ask “Who is NAME into?” Offer Male, Female, Both and Other for attraction, independently of the subject’s gender.
5. Ask about the relationship and play the selected reply. Use the entered name throughout the questions, profile, playback and summary. Only selecting “I am NAME” changes references to “you” and “your”, including when revisiting earlier questions.
6. Require one to five photos from the camera, file picker or both. Open Wrapped directly once the complete report passes validation. Keep profile editing accessible from the results.

Keep the sound toggle, Back navigation and profile edits. Recalculate the sign whenever the birthday changes. Starting over clears the profile.

## Photo edition

Accept only files selected by the uploader. Reject URLs and image IDs. Without a key, allow local previews and offer **Check again**. Show [the file picker](redflag-vault/features/photo-analysis/CONTEXT.md) immediately. Preview files locally. Explain what goes to Google Gemini and obtain permission before analysis. Reset consent when the selection changes.

Run MediaPipe locally. Retain only framing, brightness and counts of faces and poses per image. Accept zero detections. Send each still to the server for validation, normalization and Gemini analysis of visible details. Keep landmark coordinates, the entered name, exact age and birthday out of the requests.

## Wrapped report

For the [final Gemini request](redflag-vault/decisions/2026-12-12-wrapped-report.md), combine validated observations and frame summaries with age range, zodiac sign, gender, attraction and relationship. Accept only three integer scores from 0 to 100 and four valid selections from the writing catalog. Use authored wording throughout. Never infer identity, mental state, character, relationships or fidelity from appearance or demographic traits.

Show progress. Require a completed analysis for every photo and a valid final response. On cancellation or failure, discard the new run. Offer another selection or Back without automatic retries or substitute scores. End the questionnaire at photo submission. Changes to the quiz summary require fresh consent and analysis through **Update Wrapped**.

## Playback and export

Show the [ten full-screen cards](redflag-vault/features/wrapped/CONTEXT.md) with manual reveal, visible controls and keyboard navigation. Show the submitted photos in the intro, summary and conclusion. Use the first photo for the puzzle. The two optional range estimates and reveal actions have no effect on the Gemini report. No location access is needed. Respect reduced motion. Replay the completed results without another request. Provide a static summary, profile editing and reset.

Show only Physiological tests, Couple prediction and Hinge extension under Premium. Use blurred placeholders and labels. Unlock displays “Premium is coming soon.” No Premium results are generated.

Draw and preview the PNG in the browser. Offer Story, Portrait and Square sizes for a cover, revealed result or full summary. Enable the entered name by default and require explicit selection to include the first photo. Share or save only the current preview. Use only the website origin for links. Keep answers and files in memory and clear them on restart.

See the [UI guide](redflag-vault/design/UI_GUIDE.md), [system boundary](redflag-vault/architecture/SYSTEM.md) and [acceptance evidence](redflag-vault/runs/ACCEPTANCE.md).
