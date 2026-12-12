# The Red Flag specification

## Product

An overconfident scoring system plays on well-known dating stereotypes and shows how others might read the things in a person's photos. The copy stays deadpan and never labels itself as satire, a joke or a disclaimer; the joke lands on its own.

Results come from two separate streams, shown as **Photo edition** and **Fictional storyline**:

- **Photo edition** reads literal, visible features such as mirror selfies, gym settings, poses, camera angle, clothing, accessories and props. It turns them into themed cards and fixed photo-style scores. Real photo runs describe the photo.
- **Fictional storyline** comes from scenario choices in the questionnaire and a seed. It produces the trait themes and the Cheater Index.

The photo never feeds trait scores, the Cheater Index or the storyline seed. Facial geometry, body shape, skin tone, identity and demographic attributes never feed any score. Relationship verdicts come only from the fictional storyline.

## Cheater Wrapped onboarding

Use a split desktop hero and a stacked phone layout. The “Expose a Cheater” card starts the questionnaire with a first name via Enter or the arrow. Present the research pitch in How it works. Keep the public copy deadpan.

1. Ask for age in whole years.
2. Offer Male, Female and Other with he/him, she/her and they/them respectively.
3. After Continue, show the selection and an animated response on a separate screen. Leave Talking Stage/Situationship silent. Self switches subsequent references to second person.
4. Require one to five valid local photos via file picker or drop. Allow preview, replacement and removal.

Show progress, support Back and reduced motion, and finish with an editable profile. Changing the name, exiting or starting over clears prior answers. Playback and analysis are future work.

## Subsequent feature work and acceptance criteria

| Area | Requirements and acceptance |
| --- | --- |
| Presets | Show a two-column grid of built-in fictional subjects before upload. Identical preset cues and scoring version reproduce the same value. |
| Player | Show the weighted signals in a selectable tracklist. Highlight the active row and show its explanation beside the list on desktop or below it on mobile. Verify keyboard, touch, independent scrolling, and long labels against the UI guide. |
| Wrapped | Replay a brief portrait sequence for each completed run. Verify progress segments, one oversized number and short deadpan line per slide, visible controls, keyboard shortcuts, edge tap zones, and instant reduced-motion cuts. |
| Photo analysis | Preview and analyze locally with MediaPipe Face Landmarker for facial landmarks and expression cues and Pose Landmarker for visible posture such as shoulder alignment and body angle. Produce a labeled image gag such as “Suspicious Camera Angle” with explanations about the image. Identity matching and biometric profiles are out of scope. Verify that image and raw landmark arrays never enter network payloads and are released when the run is cleared or replaced. |
| Reports | A server endpoint validates request and response shapes and calls OpenAI using a server-only key. Allowlist coarse cues and precomputed joke values. Exclude photos, raw landmarks, names, and user identifiers. The model phrases short deadpan lines. Application code computes all scores and weights. Presets and photo runs render a local fallback on generation failure. |
| Sharing | Provide no share-card or poster export. Verify a one-click explanation from the bottom verdict bar. |

## Runtime states

| State | Expected behavior |
| --- | --- |
| Empty | Offer fictional presets first and an upload entry point below. |
| Loading | Show local analysis or report progress, and keep clear or replace available. Ignore completions from superseded runs. |
| Unsupported image | Explain the issue and let the user choose another photo. |
| Missing landmarks | Explain which cue could not be read and omit unavailable signals. If no cues are usable, ask for another image without producing a value. |
| Report error | Keep the result available and display the local fallback with a short status. |

Follow the [canonical UI guide](redflag-vault/design/UI_GUIDE.md) and [system boundary](redflag-vault/architecture/SYSTEM.md). See [acceptance evidence](redflag-vault/runs/ACCEPTANCE.md) for what currently runs.
