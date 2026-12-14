---
id: acceptance
date: 2026-12-12
status: active
tags: [checks, evidence]
---

# Observed check results and blockers

## Context

Repository initialization.

## Decision

See the verification table below.

## Consequences

Player, Wrapped, MediaPipe, and OpenAI checks remain planned.

| Check | Status | Evidence |
| --- | --- | --- |
| Registry install | Failed | npm returned ENOTFOUND for registry.npmjs.org. No lockfile was generated. |
| Dev server startup | Passed with local dependencies | Next.js 16.4.6 from Nutshell reported Ready on 127.0.0.1:3021. |
| HTTP smoke check | Failed | Two loopback requests timed out. |
| Static render and syntax | Passed | Both TSX modules transpiled. React rendered two fictional verdict labels and the satire link. Node parsed the JavaScript configs. |
| Production build | Failed | Webpack compiled with local dependencies exposed through NODE_PATH. Next's TypeScript phase could not resolve locally uninstalled Next and React declarations. |
| Standard lint and typecheck | Unrun | npm launched the scripts, but project-local eslint and tsc binaries were unavailable. |
| Vault and secrets | Passed | All 19 managed Markdown files are indexed once and local links resolve. Checked the source tree for credential patterns, populated environment files, private key files, and photos. |
| Git and remote | Failed | Git identity is configured. The workspace denied creation of .git. A read-only ls-remote attempt against https://github.com/paddybanerjee09/theredflag.git failed to resolve github.com. No local branch, commit, or PR was created. Remote refs and protections are unverified. |
| Player, Wrapped, MediaPipe, OpenAI | Planned | See [SPEC.md](../../SPEC.md). |

### 2026-12-12 · Introductory home page

- Copy revision passed. The static React render matched all three supplied paragraphs exactly and showed the disabled “Have suspicions?” button. Both TSX files passed the source type check again.
- Passed with dependencies available locally from Nutshell. TypeScript checked both TSX files, and React rendered the logo and disabled question button without the previous preset grid. The original PNG matched its source hash. Sampled pixels confirmed white lettering, a red flag and a near-black background through the filter. The SVG icon parsed as square.
- Next.js reported ready. Browser verification is pending because the localhost connection timed out and the browser blocked file previews. Project lint and production build remain unrun for this iteration because the registry was unreachable and dependencies were missing.
- The scaffold commit 25c6d9a now tracks origin/init/scaffold. Local edits remain on that checkout because Git denied writing the feature branch ref. Remote access from the shell failed at DNS resolution.

### 2026-12-12 · Draft pull request verification

- With project dependencies installed, ESLint, the TypeScript `--noEmit` check, and the Next.js Webpack production build passed. The build prerendered `/` and `/icon.svg`.
- Headless Chrome loaded the production homepage at 390 × 844 and 1440 × 900. At both sizes it loaded the filtered logo and SVG favicon, showed all three intro paragraphs and the disabled button below the logo, and had no horizontal overflow.
- GitHub confirmed homepage commit `768c05f` on `codex/intro-home` and opened [draft PR #1](https://github.com/paddybanerjee09/theredflag/pull/1) against `main`. GitHub reported `main` unprotected with no active branch rules.

### 2026-12-12 · Onboarding art direction

The canonical guide retains all 22 supplied sections. Section 5.4 adds responsive criteria for the desktop split layout, mobile flow, tablet widths, zoom and touch. The guide passed `git diff --check`.

### 2026-12-12 · Cheater Wrapped onboarding

- Passed `npm run lint`, `npm run build` and `npm run typecheck` on the redesigned app.
- Chrome exercised the homepage at 320, 390, 720, 768, 844, 1024, 1440 and 1920 CSS px. Checked a landscape viewport, keyboard navigation, reduced motion, long names and an emulated phone touch walkthrough.
- Verified name and age validation, all seven relationship reactions, all three gender mappings, second-person wording, Back, summary edits, exit and reset.
- Tested corrupt file recovery, file chooser, drop replacement, preview URL revocation, removal and skipping with synthetic inputs. Observed no HTTP requests during portrait selection through profile review.

### 2026-12-12 · Required portrait and relationship replies

Lint, production build and typecheck passed. Chrome verified the research copy in How it works, all seven relationship paths, timed and manual transitions, and the photo requirement for empty, corrupt, valid and removed portraits. This supersedes the earlier skip path.

### 2026-12-12 · Research layout and photo gallery

Chrome verified the two-column pitch at 1024 and 1856 CSS px and stacked reading order at 320 and 390 px without horizontal overflow. Verified multi-selection, dropping additional files, the five-photo cap, replacement, removal and a five-thumbnail summary with generated images. TypeScript passed.

### 2026-12-12 · Default audio

Chrome verified the enabled initial state, first interaction cue, silent navigation after muting and a new tone on re-enable. TypeScript passed.

### 2026-12-12 · Reviewed image service

The five calibration tests and seven service integration tests passed with harmless fixtures and a mock destination. The service tests covered invalid inputs, disabled uploads, consent, blocked and uncertain verdicts, timeout, retry, exact artifact binding, metadata removal, hostile text, refusal and session limits. Six decoder and verdict tests passed in isolation. No live API key, evaluated safety provider or public upload authorization was present.

### 2026-12-12 · Onboarding and independent Wrapped

- All 21 tests passed, including every story path with three seeds. ESLint passed. The initial typecheck found stale generated routes from the vision lab. The production build refreshed them, passed and included the isolated decoder. A subsequent typecheck passed.
- The local production server reported both upload and live vision capabilities off. Forged approval, unknown IDs and a direct image request returned 422.
- Browser checks at 320, 390, 1024 and 1280 CSS pixels covered image selection, replacement, review, editing, keyboard playback, replay, summary, square poster preview, reset and skipping. With choices held constant, the score remained 53 after dropping the two photo cards. No browser errors appeared in that run.
- A temporary loopback fixture simulated slow safety and analysis responses, a rejection and an unavailable service. Verified neutral rejection without a preview, replacement, cancellation and a story-only finish. External sharing and live OpenAI accuracy were not exercised.
- [Draft #7](https://github.com/paddybanerjee09/theredflag/pull/7) targets main at d12baa6. GitHub reported main unprotected and no active rules. Require PR review before merging. The older drafts overlap in memory and should be reconciled separately.

### 2026-12-12 · Wrapped caption

The mock provider received only partner pronouns and authored scenario prompts and selections for all three attraction choices. Invalid selections, extra fields, oversized input and cross-site requests failed before dispatch. Missing credentials and unavailable, refused or malformed responses retained the authored ending. No live key was configured.

### 2026-12-12 · Birthday reveal and attraction

- All 26 tests, ESLint, production build and typecheck passed. The sign tests cover all 12 transitions, invalid dates and February 29.
- Chrome at 1440, 390 and 320 CSS pixels covered the research proposal, date validation, timed and reduced-motion reveals, independent gender and attraction choices, back navigation, profile edits and reset. Editing the date recalculated the sign.
- Verified a keyless response, a simulated caption, summary, replay and PNG canvas output at all three poster sizes. The caption request contained just the attraction selection and three choice indices.
- [Draft #9](https://github.com/paddybanerjee09/theredflag/pull/9) builds on #7 at 2c37006. GitHub reported main at d12baa6 unprotected. Require PR review before merging.

### 2026-12-12 · Photo processing without a local content verdict

- `npm test` passed all 23 tests. `npm run lint`, `npm run build` and `npm run typecheck` passed. The build needed write access to the linked checkout. All 16 active vault notes are indexed and their relative links resolve.
- Exercised the built photo route with all four combinations of the upload flag and a mock vision key. Only a consented still with both settings enabled reached the mock, which received a metadata-free PNG. The response advanced from analysis to completion.
- Synthetic fixtures covered orientation, invalid input, animation, missing consent and provider refusal. No live provider calls or personal photos were used. The built client no longer contains the image safety progress step.
- Verified `origin/main` at `9cfa4ec` with no branch protection or effective rules. Require PR review before merging. The feature branch includes the onboarding work from [draft #9](https://github.com/paddybanerjee09/theredflag/pull/9).
- GitHub confirmed [draft #10](https://github.com/paddybanerjee09/theredflag/pull/10) against `codex/zodiac-wrapped`. Commit `776b905` contains the tested upload change. Main subsequently moved the separate category note at `2e88e83`.

### 2026-12-12 · Named questionnaire and Gemini uploads

- `npm test` passed 25 tests. `npm run lint`, `npm run build` and `npm run typecheck` passed. All 17 active vault notes are indexed with valid relative links. The supplied key was absent from repository files and the production client assets.
- The browser showed the existing age field from `2c37006` first, then February 29, the sign reveal, three gender choices and four attraction choices. Both persisted on the profile. Verified name-based prompts, second person after selecting self, and restoration of the name after changing the relationship.
- The production picker opened directly and previewed a synthetic input before consent. After submission, live Gemini analysis returned photo cards and the profile retained the photo count. A separate live caption request passed with Both and anonymous scenario choices. No personal photos were used.
- Gemini initially rejected the detailed schema as too complex. Keeping numeric and length limits in the local parser resolved the error. Tests covered malformed responses, provider refusal, missing permission and request boundaries.
- Verified `origin/main` at `2e88e83` without branch protection or effective rules. Require PR review before merging.
- GitHub confirmed [draft #11](https://github.com/paddybanerjee09/theredflag/pull/11) against `codex/photo-uploads`. Commit `c598d04` contains the tested questionnaire, photo upload and Gemini changes.

### 2026-12-12 · Upload-only photo selection

- All 25 tests, lint, typecheck and the production build passed. Service tests generate images in memory and reject JSON, text URLs and non-image content types before any provider request.
- The production server returned HTTP 404 for both retired asset URLs and 422 for both retired ID requests. Checked client, server and public files for stale labels and paths.
- Verified file selection, local preview, removal, skipping and editing from the profile in the browser. The project logo stayed in the browser. No new live Gemini call was needed.

### 2026-12-12 · Required photo review

- All 25 tests, lint, production build and typecheck passed. The rebuilt homepage specifies one to five photos.
- Browser checks with a temporary local service verified that empty selection, unavailable analysis and a rejected file never offered a path to the profile. Checking availability again kept the selection and analysis required permission.
- A successful response enabled review, the one-photo profile and the assessment. Cancelling an edit kept the completed photo. No photos were sent to Gemini during this check.

### 2026-12-12 · Camera capture

- All 25 tests, production build and typecheck passed. The local homepage returned HTTP 200 and served the camera controls.
- Simulated video streams verified JPEG capture, scaling, video-only requests, denied permission and cleanup after cancellation during startup. No physical camera was used.

### 2026-12-12 · Direct Gemini photo results

- All 23 tests, lint, production build and typecheck passed. A service test held the input constant, changed the Gemini findings and verified the cards and posters changed with them.
- A simulated batch check covered empty selection, missing credentials, rejection or outage after one successful image, malformed results and two completed photos. Only the completed batch advanced.
- The local production app processed two synthetic graphics via live Gemini. The first result opened directly. Verified separate photo numbers, observations, style points, summary, replay, profile edits and poster selection. External sharing was not invoked.
- The existing draft targets the photo upload branch. Main advanced to `28e88bd` with a separate design note. GitHub reported no main protection or effective rules. Require PR review before merging.

### 2026-12-12 · Gemini onboarding merged

- GitHub confirmed [PR #11](https://github.com/paddybanerjee09/theredflag/pull/11) merged at `e3344b7` after approval. The application files matched the tested commit `08a2e76`. Both additional Wrapped planning notes from main were preserved.
- GitHub marked #7 merged. The commits from #9 and #10 were included in #11. PRs #3, #6, #9 and #10 were closed as superseded. All source branches were retained.

### 2026-12-12 · Integrated Wrapped player and Gemini report

- Integrated [PR #8](https://github.com/paddybanerjee09/theredflag/pull/8) at `6d8c579` with main at `e3344b7`. Used the local MediaPipe models and runtime from `df1a65f`. Preserved vendor bytes on Windows and verified model and runtime checksums.
- All 36 tests, lint, production build and typecheck passed. All 20 active vault notes were indexed with working links. The Gemini key was absent from repository files and browser assets.
- In Chrome at 390 x 844, submitted two synthetic graphics with a synthetic profile. Both MediaPipe models loaded. Two live Gemini image calls and one final report succeeded. The displayed score matched the report. Checked all ten cards, previous navigation, Premium, the seven-result list, both photo thumbnails and all three PNG preview sizes. No external sharing or personal photos were used.
- At 1440 x 900, replay reused the score without another request. Changing attraction required new consent. Starting over cleared the profile. At 1024 x 768, simulated a failed second photo, malformed report and cancellation. None opened Wrapped.
- GitHub reported no main protection or effective rules during verification. Require PR review before merging.

### 2026-12-12 · Local photo conclusion and share composer

- Verified the merge of [#8](https://github.com/paddybanerjee09/theredflag/pull/8) at `c583a28`. GitHub reported no protection or effective rules on main. Require review before merging.
- All 36 unit tests passed, including the exact three Premium labels. Lint, typecheck and the production build passed on the integrated working tree.
- Inspected Chrome renders of the conclusion and share dialog with up to five synthetic photos, a 60-character name and maximum scores. Checked all three PNG sizes, the spoiler-free cover and the seven result variants. No personal photos or external sharing were used.

### 2026-12-12 · Interactive player

- Retained the consented Gemini generation flow from #8 by owner direction. Estimates, tile clears, map movement and the puzzle stay local. Checked all eight map sites in Chrome, including their final pin alignment and instantaneous reduced-motion state.
- The production Chrome run passed at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with motion enabled and reduced. Checked all ten cards, earlier reveals, keyboard and pointer input, holding during the zoom, replay, profile focus, edits and reset.
- Exercised five synthetic files, a 60-character name, three maximum scores and a long destination across eight sizes from 320 × 568 through 1920 × 1080. Adjusted long headings, the landscape ticket and the puzzle release transition after inspecting the results.

### 2026-12-12 · Browser regression suite

- Run `npm run test:browser` against the local production server. The suite uses Playwright with installed Chrome, synthetic uploads, a simulated frame worker, intercepted photo and report responses, and stand-ins for device sharing and the clipboard.
- Verified 1080 × 1920, 1080 × 1350 and 1080 × 1080 images. SHA-256 hashes of the preview, download and file handed to the share target matched. File sharing, link fallback and clipboard checks used the site origin. No public page was created.
- The browser run exercised permission reset, unchanged and changed age groups, touch drag and retry, keyboard-only replay, and return of focus after both sharing and closing the player. Live provider and native share sheet behavior were outside this run.

### 2026-12-13 · Continuous Wrapped scene

- Brought the scene, swipe and 100% sizing work from the demo branch onto main without the demo content or its fixed story.
- The browser suite failed with motion on, because taps and the puzzle drag landed on the root during a View Transition. Replaced it with an inert outgoing copy. The suite now scopes card checks to the live card and waits for the entrance to settle before measuring the puzzle.
- Typecheck, lint, 36 unit tests, the production build and all 12 browser configurations passed. Main passed the same suite before the change.
- Local live reports fail: Gemini rejects the configured `AQ.` key with 401 `ACCESS_TOKEN_TYPE_UNSUPPORTED`. A retest the same day listed models and generated text with that key, so the rejection was temporary.

### 2026-12-13 · Photo signal rubric

- Before the change, nine final requests with very different observations on `gemini-3.6-flash` all returned score 68–88 and lavender 12–20, and excuse index 0 every time.
- With the 74-label rubric on `gemma-4-31b-it`, fifteen requests over five observation sets returned score 50 with no observations, 32–34 for a trail, pet and smile, 30 for a library set and 98 for a club set with a cropped-out person. Caught ranged from 45 to 98. Lavender moved only for the library set, at 38.
- 8 of the 15 requests failed, from 30-second timeouts or rejected requests, with three sent at once. Live photo-to-label accuracy on real photos was not measured.
- Typecheck, lint and 38 unit tests passed.
- Follow-up: the final request now allows 60 seconds on the server and 75 in the browser. 51 labels affect lavender, which starts at 30. These two changes were not probed live.

## Affected files

app/, lib/, tests/ and the vault
