# The Red Flag specification

## Voice and homepage

Treat the premise with complete seriousness. Use the approved copy in `app/page.tsx` with a sticky landing header and a top link. Retain the smiley without a slogan. The only exceptions to the public voice are the identical footer and spouse overlay in `app/disclaimer.ts`. Preserve the wording in both places and state data handling accurately.

## Onboarding

Enter a first name and ask five questions in order.

1. Ask “How old is NAME?” using the supplied first name. Accept only whole years from 18 through 125 inclusive.
2. Ask for gender using Male, Female and Other.
3. Ask “Who is NAME into?” Offer Male, Female, Both and Other for attraction, independently of the subject’s gender. Use the supplied answer to select the required partner pool or pools on the high path.
4. Display Partner, Spouse, Ex, A friend, None of your business and Talking Stage/Situationship after the self option. Retain the internal Undisclosed value. Ask about the relationship and play the selected reply. Use the entered name throughout the questions, profile, playback and summary. Only selecting “I am NAME” changes references to “you” and “your”, including when revisiting earlier questions.
5. Require one to five photos from the camera, file picker or both. Before opening the picker or camera for the first time in a run, ask the uploader to confirm they are at least 18. This is a self-declaration. Back or Escape preserves the answers. An underage declaration ends the run and clears the answers.

Keep the sound toggle, Back navigation and profile edits. Block progression on an invalid age. Back cancels an edit and restores the saved profile. Starting over clears the profile and the uploader’s declaration.

## Photo edition

The [initial release plan](redflag-vault/decisions/2026-12-25-initial-screening-scope.md) excludes Project Arachnid and independent CSAM screening. Keep the existing safeguards. The screening verdicts below are test fixtures only.

The app supports [local previews](redflag-vault/features/photo-analysis/CONTEXT.md) on every host. On loopback only, offer [real on-device MediaPipe review](redflag-vault/decisions/2026-12-25-local-mediapipe.md) after adult confirmation and permission. In the regular Next.js app, stop at review and keep photos and answers in this tab. Accept files selected by the uploader. Reject URLs and image IDs. The Next.js route reads no provider credentials and cannot enable uploads or generation.

The [private launcher](redflag-vault/decisions/2026-12-29-private-limits.md) permits repeated, owner-initiated reports on IPv4 loopback. Require explicit review, permission for full images and answers, a fresh grant-only declaration for each Generate click, verified project coverage and a single-use upload grant. Bind the ordered manifest, exact answers, reviewed files and upright selections together. Use the [position rule](redflag-vault/decisions/2026-12-25-face-suggestions.md) on input counting and generation. Keep raw detector results local. Never retry automatically.

Show photo guidance before submission. Keep review compact, with a full-frame precision view and a W arrangement at five. Pair photo permission with a visible OpenAI notice wherever a real transfer can happen. Label local and simulated states accurately. Keep separate operator checks private.

The browser tests simulate a submission. With files selected, display the [conditional processing notice](redflag-vault/decisions/2026-12-25-mock-disclosure.md) before the existing permission checkbox. Keep the mock status, purpose, recipient, exact age and attraction visible. Expand the remaining fields and selection details on demand without changing permission or making requests. Require permission before the [eligibility check](redflag-vault/decisions/2026-12-24-adult-photo-eligibility.md) and reset it when the selection changes. Check eligibility before local analysis, upload or generation. The server in service tests validates the uploader’s adult declaration and the subject’s exact age. Require a single-use approval bound to the session and the same whole-year age, valid for 30 minutes.

Run [Face and person detection](redflag-vault/decisions/2026-12-25-person-check.md) after permission in one browser worker. Auto-select a lone face only without evidence of another person. Show numbered rings and buttons for up to six faces. Require manual selection when a person is found without face suggestions or the face count exceeds six. Accept a deliberate point anywhere on an upright, non-blank image, including when neither detector finds the intended person. Ask the uploader to confirm the same subject in every frame. Keep the entire batch local until every selected image passes. Allow Retry for technical errors. Replace or remove uniform blank frames. Preserve other selections and require fresh permission on changes. Never send invalid photos to OpenAI for counting or rejection.

In the local mock, require [preflight and shared limits](redflag-vault/decisions/2026-12-25-mock-admission.md) before upload. Verify a fresh challenge for each deliberate submission and consume one session-bound grant for the exact approved manifest. Reserve the maximum simulated cost before generation. Stop on an unavailable check, unavailable shared state or insufficient budget. Preserve local review on failure and never retry automatically.

In the mock, a [sitewide stop](redflag-vault/decisions/2026-12-25-mock-emergency-stop.md) interrupts pending work and withholds unfinished reports, even across an immediate restart. Revoke unused approvals and grants, keep local selections and require fresh permission before trying again. Preserve usage limits and settle any verified charge once.

Bind each selected region or manual point and frame summary to a temporary photo ID. Submit one [bounded batch](redflag-vault/decisions/2026-12-25-luna-batch.md) after review. Enforce 12 MiB per reviewed file and 60 MiB total for normalized images. The personal launcher also enforces 20,000,000 bytes per normalized PNG. Use [local preparation](redflag-vault/decisions/2026-12-26-consumer-stills.md) for originals through 64 MiB, 72 MP and 16,384 pixels per side. Keep ordinary JPG, PNG and WebP stills through 4 MP within server limits. Turn larger sources and supported still GIF, BMP, AVIF and HEIC/HEIF files into upright full-frame PNGs before review. Keep all reviewed images at their approved dimensions. Distinguish single PNG overflow, batch overflow and conversion timeout before counting. In service tests, simulate checks on originals and the exact oriented PNGs with injected decisions. Stop before generation on any missing, uncertain, blocked, expired or mismatched verdict. A simulated escalation stops the batch and triggers a data-free test signal. Keep independent region rechecks confined to comparison tests with an injected detector. Keep raw landmarks and detector scores out of requests. Keep the region, face counts, temporary IDs, approval and uploader declaration out of the generator. On expiry keep local checks, clear permission and request a fresh session after confirmation.

## Wrapped report

The [reviewed story](redflag-vault/decisions/2026-12-29-reviewed-stories.md) is version 3. Both the private and rehearsal paths use the same strict schemas. For one complete report, make two sequential gpt-6-luna generations with xhigh reasoning, 32,768 maximum output tokens apiece including reasoning, default service tier, no tools and storage disabled. Check the exact count for each private request. Never show a draft, private criticism, reasoning or a substitute report.

1. The writer sees the exact questionnaire and each upright, normalized, numbered frame in order, with framing, brightness and any required selection point. Require one visible observation per frame, in order, separate from the imagined events. Consider the ordinary and comic readings of the whole set before scoring. Keep repeated views of a setup together. A strong detail can support distinct callbacks. Use shared activities or a background role without claiming a real relationship, inferring sexuality or identifying a person. Never present actual conduct, character or fidelity as established by appearance. Never read private text aloud.
2. An independent editor sees the validated draft with its evidence, citations and questionnaire. Test the logic, immediate clarity, consistency, specificity and humour of each reveal. Request only necessary text replacements. Leave accepted writing untouched. Apply edits to a copy on the server and validate the entire result before release. Refusals, timeouts, bad patches and contradictions withhold the report. Allow explicit recovery.
3. Check the accepted report again in the browser against the reviewed batch. Each line carries one or two different one-based references to that batch, at most 160 characters and a complete ending. Role titles may use up to 40 characters and share their line's citations. Reject markup, links, unsupported tokens, unknown keys, mixed branches and obsolete versions. Visible detail, tone and narrative logic still require human review.

Use an integer Cheater Score from 0 through 100 answering the question of likelihood. The score selects exactly one branch. Each starts with the score and a cited payoff. Never adjust it in response to interactions.

- **50–100** gives the viewer a censored first-person excuse, 24-hour read time displayed in local 12-hour notation, reaction, giveaway, independent odds of being caught, a matching alibi, credibility, Cheater Type, two clues and an anonymous partner role. Odds and credibility each run from 0 to 100. Higher credibility means a more believable alibi. Male and Female require only the corresponding candidate. Both and Other require both candidates and a preference. Keep only the selected candidate for presentation.
- **0–49** gives the viewer a brief congratulation and “We figured out why.” Show willingness and opportunity independently from 0 to 100, 0–10 invitations with correct grammar, an archetype, three to five distinct obstacles with cited lines and a market demand chart. Require positive integer shares summing to 100 with Moral conviction at 5–15 inclusive. Require 4–12 integer demand readings from 0 to 100 with a matching caption and a cited final point. Preserve distinct low-interest and low-opportunity stories.

Address the viewer across questions, titles, dialogue, captions, labels, accessibility text, transcript and exports. Use second person for Self. For other relationships use the supplied name through fixed references or clear pronouns, using singular they with plural verbs where appropriate. Keep first-person texts intact. Do not assume romance with friends or undisclosed connections.

## Playback and export

Follow [Wrapped playback](redflag-vault/features/wrapped/CONTEXT.md). Give the viewer control over each reveal. Keep a distinct rhythm for the prediction, redaction, odds, alibi, type and mystery. On the low path allow about two seconds for the compliment before the turn. Let viewers lock bars, inspect invitations and pie slices, and follow the cited photo to the final market value. Use text equivalents for charts and reduced motion. Provide tap, swipe, keyboard, pause, Back, replay, sound, close, profile editing and reset. Keep onboarding progress separate from playback. No decorative submitted photos, venue card, map, puzzle, slide counter or Premium promotion.

Show the actual source images together when their line appears. Allow full-frame inspection, pause and focus restoration. Use a single accepted report for playback, transcript, branch summary, replay and PNG. Saving changes to age, gender, attraction, relationship or photos requires fresh permission and a new submission. Starting over clears the in-memory profile and report.

Keep Share at top right. Offer a spoiler-free cover before an answer, the current result after its reveal and a branch summary at the end. Render Story, Portrait and Square locally. Include the name by default with an opt-out that also removes prose references. Keep photos off by default and offer only eligible cited images. Keep the warning outside the image. Preview, save or share the same PNG. Use only the site origin in links.

## Private controls and evaluation

Apply [private limits](redflag-vault/decisions/2026-12-29-private-limits.md) across interactive and command-line reports. Reserve US$0.10 and one slot before the first provider transfer. Retain uncertain charges, settle verified stages once and stop on overrun. Enforce US$10 per UTC day, US$30 per grant cycle, available verified funding, 25 attempts per session per rolling half hour, 50 per network per rolling hour and 100 per rolling day. Limit an unattended job to 100 attempts across rounds with one report in flight. Do not change the public route or public controls.

The [folder evaluator](redflag-vault/features/report-generation/CONTEXT.md) runs locally against an explicitly authorized frozen manifest. Dry runs use no provider. Keep labels and paths out of the two generations. Split by person, preserve untouched holdouts and compare locked results with expected story directions only. Keep personal media, marker maps, manifests, individual results and raw responses outside Git and public assets.

See the [UI guide](redflag-vault/design/UI_GUIDE.md), [system boundary](redflag-vault/architecture/SYSTEM.md) and [acceptance evidence](redflag-vault/runs/ACCEPTANCE.md).
