---
id: acceptance
date: 2026-12-26
status: active
tags: [checks, evidence]
---

# Observed check results and blockers

## Context

Dated results for local checks and integration work. The initial table records the original scaffold.

## Decision

Use the latest dated entry for current verification.

## Consequences

### Initial scaffold checks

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

### 2026-12-24 · Adult eligibility and five-question onboarding

- Started from `0792b86` after [PR #16](https://github.com/paddybanerjee09/the-red-flag/pull/16) merged into `main`. The clean baseline passed `npm ci`, 36 tests, lint, production build, typecheck and all 12 Chrome configurations. GitHub reported no active rules for `main`. No protection settings changed.
- The D28 working tree passed all 42 tests with `npm test`, plus `npm run lint`, `npm run build` and `npm run typecheck`. The production `npm run test:browser` run passed in Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. The loopback server stopped after verification.
- Verified the [D28 scope](../decisions/2026-12-24-adult-photo-eligibility.md) using synthetic files and no provider credentials. The local production route reported `vision: false`. A direct loopback check confirmed the cookie scope and 30-minute lifetime. Eligibility, photo and report POSTs all returned uncached 422 responses.
- Chrome confirmed a valid subject age and separate adult declaration were needed before the picker. Age 17 stayed invalid across Back and resume. An 18-year-old could preview a synthetic image without a POST or worker. Refresh required a new declaration. An intercepted denial started no worker, upload or automatic retry.
- The simulated service checked strict whole-year bounds, expiry, session isolation and approval binding before image processing. A new approval at age 28 rejected an age-27 receipt from the same session. The final mock received only the adult band for age. Existing approvals and their own receipts expire together after 30 minutes. Immediate revocation remains open before live use.
- Browser coverage includes the five-step order, keyboard and pointer input, Back and Escape, the underage reset, changed permissions, profile editing, replay and the three PNG sizes. An invalid draft can be cancelled and an unchanged age saved. Saving 27 → 28 → 38 → 27 requires a fresh report even after restoring the original age. The owner accepted the phone, short landscape and restriction layouts in D38.
- No live model calls, billed requests, external sharing, camera hardware tests or deployment. The full report and device share destinations were simulated. The uploader’s declaration and photo permission are self-reported.

### 2026-12-24 · D52 per-photo selection and recovery

- Tested the local changes on `codex/luna-wrapped` based on `0792b86`, including the uncommitted D28 changes. See the [approved review rules](../decisions/2026-12-24-photo-selection.md).
- Passed all 63 tests with `npm test`, plus `npm run lint`, `npm run build` and `npm run typecheck`. The real local decoder processed synthetic images. Detector and generator calls were test doubles.
- The worker tests exercised 96-pixel and 0.70 boundaries, uncertain permission, close crops, unknown and tied expressions, missing or ambiguous poses, overlapping faces, reversed detection order, stale IDs, cancellation and the 5-second face and 2-second pose deadlines. Review tests covered replacement with identical bytes, retained IDs, automatic selection, manual selection and target changes on retry.
- Service tests covered the 4 KiB selection bound, the 0.50 overlap threshold, count mismatch, ambiguous or failed matches, a stalled server recheck, session expiry, duplicate IDs, swapped receipts and omission of regions and identifiers from the generated request. Blocked photos received no simulated analysis.
- `npm run test:browser` against a local production build passed in Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. The suite also ran focused phone checks for local previews, rejected eligibility, mixed failures, replacement, removal, retry, touch and keyboard selection of two through six faces, seven-face overflow and expired admission. A fresh explicit submission reused the retained checks after renewed permission.
- The owner reviewed and retained the full-frame layout and numbered controls in D62. Generated shapes and solid images drove the fixtures. No personal photos, live generation, external sharing, billed requests or deployment. No real detector, device performance or model accuracy was evaluated. All local production servers stopped after verification.

### 2026-12-24 · D68–D78 contextual results and Alibi Credibility

- Tested the uncommitted [contextual report](../decisions/2026-12-24-contextual-wrapped.md) together with D28 and D52 on `codex/luna-wrapped`, based on `0792b86`. Local and remote main matched. GitHub returned no active rules for main and no remote Luna branch. No protection changes.
- Passed `npm run lint`, all 68 tests with `npm test`, `npm run build` and `npm run typecheck`. Corrected an initial lint failure in the canvas test by tracking the canvas element. The service tests injected two distinct valid responses to the same signed inputs and verified the report used the supplied values and lines. Empty observations still included framing and brightness.
- Checked missing and extra fields, catalog bounds, all partner pools, integer limits, 90 Unicode code points, malformed or repeated lines, links, markup, refusal and truncation. Invalid replies produced no partial report, replacement wording or automatic retry.
- `npm run test:browser` passed against the production build in Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. Rechecked the preview, age gate, denial, group selection, photo recovery and expired session paths. The owner approved the phone prompt, answer and long-caption layout in D78.
- Verified the standard card-five reveal by tap and Next, the three result pairs in playback, the results list and text drawn into individual PNGs, and all three pairs on phone keyboard replay without a new request. The summary PNG retained its two headline statistics. Saved and simulated shared PNGs matched the previews at 1080 × 1920, 1080 × 1350 and 1080 × 1080.
- Direct loopback checks returned `vision: false`, a scoped 30-minute session and uncached 422 responses for eligibility, image and report submissions. Temporary servers stopped after testing. Synthetic files, simulated detectors, provider responses and sharing only. No live calls, billing, deployment or external sharing. Model quality and real device latency remain unmeasured.

### 2026-12-24 · D90, D92–D98 photo references during playback

- Verified the [reference decision](../decisions/2026-12-24-wrapped-photo-references.md) on the uncommitted Luna worktree at `0792b86`. Main matched on GitHub. No effective main branch rules or remote Luna branch were found.
- Passed all 73 tests with `npm test`, plus `npm run lint`, `npm run build` and `npm run typecheck`. Corrected a player type import and a test counter annotation during verification. Tests cover matching observations, framing and brightness, reversed or missing photos, wrong data types, extra fields, wrong photo/detail pairs, duplicate entries and the five-detail limit. Rejection did not trigger another mock generation.
- The production `npm run test:browser` suite passed in Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. Confirmed that a mismatched source prevented playback. No reference buttons appeared before reveal. Equal photo sets grouped their details. A partially overlapping pair kept two complete sets with separate details.
- Verified touch and keyboard activation, modal pause, local image byte identity, relevant detail text, Close and Escape, focus return, same-card recovery and replay. No labels appeared in the summary or end screen. Individual result and summary canvas checks excluded source labels. Saved and simulated shared files still matched the previews.
- After extending the five-photo test, reran the focused checks and the 390 × 844 reduced-motion run. All five buttons fit in two rows at that width. Photo 5 opened the fifth file with no extra submission. The owner approved the separate and grouped layouts and the viewer in D98.
- Used synthetic images, injected detections and simulated responses. Catalog descriptions remain authored. The test harness supplies their references to exercise presentation. No live model evaluated the photo or chose a source. Direct loopback checks verified preview mode and uncached 422 responses for all three POST actions. The temporary production server stopped. No external sharing, billed calls or deployment.

### 2026-12-24 · D99–D103 custom roles and local partner selection

- Verified the [role decision](../decisions/2026-12-24-custom-roles.md) on the local Luna branch at `0792b86`. GitHub main matched the base. No main protection or active branch rules were observed. No remote Luna branch was found.
- All 79 tests passed with `npm test`. Checked all six cheater types and 33 partner IDs, both Furry variants, local selection for all four answers, excuse pronouns, supported new titles, catalog overrides, weak fallbacks, Unicode limits, separate sources and rejection of incomplete or misassigned candidates. A malformed unselected candidate also blocked the report. The mock service rejected the attraction field. Compared all 39 entries with the base and found only the previously approved D31 change to the Crystal Girl fallback.
- Passed `npm run lint`, `npm run build` and `npm run typecheck`. The first production Chrome run caught an individual score splitting across lines in the PNG. Kept short words intact during sizing and limited fixed-size text to its column. Repeated lint, automated tests and the production checks.
- The corrected `npm run test:browser` run passed at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 in normal and reduced motion. Checked request bodies and headers, fresh permission after a saved attraction edit, correct role text, the puzzle symbol, corresponding source details and pronouns, replay and exclusion of the unused candidate. Downloaded and simulated shared PNG files matched previews in all three sizes.
- The first phone review showed that the final line of the longest partner fixture needed scrolling. Applied D103 to the joined portrait puzzle. Repeated lint, production build, typecheck and both 390 × 844 motion settings. The reduced-motion check verified the 40-character title and 90-character line fit above navigation without scrolling or overlapping the puzzle.
- Checked the loopback production route directly. It returned `vision: false`, set a scoped 30-minute cookie and rejected eligibility, image and report POSTs with uncached 422 responses. Temporary servers stopped. Only synthetic images, test fixtures and simulated sharing were used. No live model calls, external sharing, spending or deployment. These checks cannot evaluate actual roast quality.

### 2026-12-24 · D104–D116 candidate scenes, map and read receipts

- D104 retained the tighter joined puzzle layout. Verified [version 2 scenes](../archive/decisions/2026-12-24-candidate-scenes.md) on the local Luna branch based on `0792b86`. Remote main matched, with no branch protection or effective rules and no remote Luna branch.
- All 90 tests passed with `npm test`. Checked the exact version and fields, two complete candidate scenes, response changes for the same signed inputs, rejection of old catalog selections, wrong details, unsupported targets, overlong text, extra fields and invalid unused candidates. Rechecked 1–120 minutes across midnight, noon display, first-person language, pronouns, outer quotes, duplicated lines, contact details, street addresses and coordinates. The tests cover specific rejection cases. They cannot establish that all unsafe or identifying content will be caught.
- Passed `npm run lint`, `npm run build` and `npm run typecheck`. Ran `npm run test:browser` against the production build in local Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900, each with normal and reduced motion. Both partner paths, checked source grouping, keyboard and touch, selected scene isolation, end list, replay and exports passed.
- The 390 × 844 reduced-motion run exercised 90-character replies, reactions and payoffs, a 48-character venue and 36-character alibi. Checked the two individual exports at 1080 × 1920, 1080 × 1350 and 1080 × 1080 with the photo included and checked source labels were absent. Saved and simulated shared summary PNGs matched the preview bytes.
- D115 and D116 followed visual review of the phone. Faded the decorative portrait behind the reaction on reveal and shortened the revealed portrait map. Repeated lint, build, typecheck and both 390 × 844 motion settings. Checked the full opening map, shorter revealed map, hidden portrait and ability to scroll to the last source button. The owner approved the revised layouts in D117.
- The loopback route returned `vision: false`, set the scoped 30-minute cookie and rejected eligibility, photo and report submissions with uncached 422 responses. Temporary local servers stopped. Only synthetic photos, injected worker and service responses and simulated sharing were used. No live model evaluation, external sharing, spending or deployment.

### 2026-12-25 · D118 revised Luna writing prompt

- Verified the [approved writing instructions](../archive/decisions/2026-12-25-luna-writing-prompt.md) in the local `codex/luna-wrapped` worktree based on `0792b86`. Compared the six sections directly with the reviewed text, including the three replacements. The 72 checked example fields were absent. The report mock still requests version 2. No change to per-image analysis, controls, playback or exports.
- All 92 tests passed with `npm test`. Checked the prompt snapshot, the complete system instruction on sparse and two-photo requests, the separate JSON payload, the absence of attraction and raw photos, and the unchanged response schema. A configured key and simulated detector without a transport left processing disabled. No network fallback was invoked.
- A direct offline writer check supplied five matching gym and mirror summaries. The mock received all five in one report request with one instruction set. An injected refusal withheld the report without retry. The repeated-photo instruction appeared in a server bundle and in none of the 23 static browser scripts checked.
- Passed `npm run lint`, `npm run build`, `npm run typecheck` and `npm run test:browser`. Local Chrome passed all six viewports with both normal and reduced motion, including the existing simulated selection, recovery, playback and export checks. The production route on loopback returned `vision: false`, set the scoped 30-minute cookie and rejected eligibility, photo and report submissions with uncached 422 responses. The local server stopped.
- Only synthetic inputs and test doubles were used. The service tests inspect the request. Chrome uses fixture replies. Neither evaluates model writing, scoring or grounding. Zero billed calls and US$0 spent. No publication.

### 2026-12-25 · D123–D129 checked photographic context

- Verified [the photo context decision](../decisions/2026-12-25-photo-context.md) locally on `codex/luna-wrapped` at base `0792b86`. Remote main matched the base. No remote Luna branch, main protection or effective main rules were present. No staging, publication or deployment.
- `npm test` passed all 101 tests through D128 and all 103 after D129. Exercised a landscape close-up, unsupported portrait citations, four spatial relations, symmetric and directional pairs, uncertainties, 0.80 boundaries, missing or unverified objects, invalid fields, duplicate claims and malformed entries beyond the first eight. Verified stable ranking, signed summaries, batch-specific source choices and grouping only on supporting photos after removal or reordering.
- Exercised all 1,470 distinct labels possible for 21 object types and four relationships. With the 31 base features and eight longest arrangements retained per photo, a synthetic five-photo request with full proofs used 7,333 of 8,192 bytes. No confidence, free-text evidence, object identity, exact coordinates or attraction answer reached the report. Compared all six D118 writing sections with the approved text again.
- Passed `npm run lint`, `npm run build` and `npm run typecheck`. `npm run test:browser` passed on the local D128 production build in Chrome at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. Verified the paused photo viewer, tight crop and both example arrangements, a rejected arrangement inferred only from object presence, and existing selection, playback and export checks.
- After D129, repeated lint, build, typecheck and the browser checks at 390 × 844 with both motion settings. The loopback production route returned `vision: false`, issued the scoped 30-minute cookie and rejected eligibility, image and report submissions with uncached 422 responses. Temporary servers stopped.
- All images, detections, responses and sharing targets were synthetic or simulated. No provider calls, billed requests or spending. These checks do not measure real photo understanding, score choices or roast quality.

### 2026-12-25 · D130–D146 single Luna request and custom observations

- Verified the [batch decision](../decisions/2026-12-25-luna-batch.md) on local `codex/luna-wrapped` at `0792b86`. At the pre-edit check, remote main matched the base. No remote feature branch, main protection or effective main rules were present. Recommend required PR review. No staging, commits, pushes or deployment.
- `npm test` passed all 95 tests after replacing per-image provider and receipt cases with batch and combined-reply checks. The five-file test verified all 15 safety verdicts before the single transport invocation, the exact five questionnaire fields, ordered cues, byte-for-byte identity with the screened normalized images, metadata removal and absence of face locators and IDs. Covered exact age mismatch, replay races, expiry, cancellation, failed checks, blocked and uncertain results, empty escalation signals, timeouts, refusal, truncation and unsupported citations. Used smaller fixture limits to exercise normalized overflow and checked the 40 MiB maximum.
- Verified all four partner paths, the 8,192-token low-effort request settings, disabled storage and tools, and no automatic retries. The approved six-section prompt matched its snapshot. All 72 sample fields stayed outside the instructions. An additional synthetic test exercised five photos with 31 standard features, five custom objects and ten proposed arrangements each. Eight qualified per photo after ranking. All four schema variants required every declared field and disallowed extra properties on every object. Checked five photo citations for one field.
- Passed `npm run lint`, `npm run build`, `npm run typecheck` and `npm run test:browser`. Chrome passed 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 under both normal and reduced motion. Verified permission, per-photo recovery, retention of selections on expiry, grouped and separate citations, the custom arrangement viewer, replay, profile edits and PNG preview, download and simulated share parity at 1080 × 1920, 1080 × 1350 and 1080 × 1080.
- The loopback production build returned `vision: false` and the scoped 30-minute cookie. Eligibility, legacy image and binary batch POSTs returned uncached 422 responses. The temporary server stopped. Only harmless synthetic images, simulated detectors, test verdicts and mock generation were used. No live calls or charges. No real visual accuracy, screening effectiveness, deployment capacity, model cost or output fit was measured.

### 2026-12-25 · D147–D153 permission, disclosure and sharing

- Verified [the mock notices](../decisions/2026-12-25-mock-disclosure.md) on local `codex/luna-wrapped` at `0792b86`. Remote main matched the base. No published Luna branch, main protection or effective branch rules were present. Recommend required PR review. No staging, commits, publication or deployment.
- `npm test` passed 95 tests. Lint, production build and typecheck passed. Chrome passed all 12 configurations on the first build at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with normal and reduced motion. The real loopback route reported `vision: false` and rejected eligibility, single-photo and batch POSTs with uncached 422 responses. The ordinary picker showed no simulated processing notice or permission control.
- Checked the D11 checkbox text, conditional copy, expandable details, keyboard navigation, retained consent when reading details, consent reset after file changes, no submissions from the panel, review and session expiry. Verified the warning between visibility settings and share controls in the player and final results. The warning stayed outside the PNG. Preview, download and simulated share bytes matched in all three export sizes.
- Reviewed synthetic phone screenshots. The expanded text was too close to the summary focus outline. Added 8 px of separation, checked the outline against the measured gap and reran lint, build, typecheck and the 390 × 844 Chrome checks under both motion settings. Verified the homepage including DSM-5, route, service, generation request and PNG exporter against their pre-change hashes. The owner approved the three reviewed layouts at D153. Temporary servers stopped.
- Only synthetic inputs and simulated recipients were used. No live generation, provider calls or spending. Release disclosures, screening, retention, deletion, withdrawal and the deferred homepage review remain open.

### 2026-12-25 · D154–D171 local admission and budget protection

- Verified the [admission decisions](../decisions/2026-12-25-mock-admission.md) on `codex/luna-wrapped` with local base and remote main at `0792b86`. Local uncommitted changes only. No staging, publication, provisioning or billing changes.
- `npm test` passed 126 tests. Tested signed session expiry and tampering, untrusted addresses, IPv4 and IPv6 network grouping, wrong action and hostname, malformed, old, concurrent and replayed challenges, five-second timeout, five-minute grant and content binding. Two workers sharing one in-memory object competed for a single grant and the last simulated reservation. Verified one dispatch and zero dispatches on denied paths.
- Tested rolling request and original-byte counters, two active slots, 90-second abandonment, unknown credit and token bounds, simulated store outage, stop during screening, UTC rollover, duplicate settlement, a throwing cost verifier, a late reply after disconnect and retention of uncertain charges. A whole-process restart and deployed PostgreSQL durability remain untested. No daily upload cap has been selected.
- `npm run lint`, `npm run build` and `npm run typecheck` passed. `npm run test:browser` passed all six viewports (390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900) with normal and reduced motion. Exercised missing verification, manual recovery, waits, local reset time, retained selections, lost responses, fresh credentials, playback, replay and PNG sharing simulations. D171 keeps the warning above the photos following the phone preview.
- The production build on loopback returned `vision: false`. Eligibility, preflight and wrapped POSTs each returned 422 with no-store. The temporary server stopped. Only injected verification, synthetic photos, mock screening, simulated generation, credit and usage figures were used. Zero billed calls and US$0 spent.

### 2026-12-25 · D172–D180 on-device MediaPipe

- Tested the uncommitted [local review](../decisions/2026-12-25-local-mediapipe.md) on `codex/luna-wrapped` at base `0792b86`. GitHub reported the same main tip and no protection on main. Recommend requiring PR review. No repository settings changed.
- `npm test` passed 146 tests. Covered still-image framing, format mismatches, dimensions and animation rejection, face contours and expression thresholds, pose geometry and ambiguity, compact responses, batch isolation, cancellation and five-second face / two-second pose deadlines. `npm run lint`, `npm run typecheck` and `npm run build` passed.
- Ran `npm run test:mediapipe` with bundled models and WASM in desktop Chrome against the production build on loopback. Used a generated blank image and the approved [public adult example](https://github.com/google-ai-edge/mediapipe-samples/blob/main/examples/face_landmarker/python/face_landmarker.py) outside Git, including a tilted version, EXIF rotation, a two-face composite and a five-file batch. No personal files. No worker before permission and explicit action. Blank input skipped pose. Missing face assets offered Retry. Missing pose assets preserved a usable face. The group required manual selection. The tilted image displayed a shoulder tilt.
- After the initial cold pose timeout, loading isolated workers together and reusing them within a batch passed. Final desktop run at 390 × 844 took 3.41 s for one and 5.04 s for five with two workers. These observations include startup with browser routing enabled. They do not establish mobile, cached or population-wide performance.
- The real browser flow allowed only loopback GETs and exposed no raw landmarks or coefficients in worker responses. Separate direct route checks returned `vision: false` and 422 with no-store for eligibility, preflight and Wrapped. Live generation stayed disabled. No provider calls or spend.
- `npm run test:browser` passed all 12 configurations at 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with reduced and normal motion. Verified the isolated non-loopback preview, age and permission gates, selected cues, failed checks, manual retries, multi-face review, admission, playback and exports. These scenarios use synthetic inputs, test workers and simulated reporting.
- Also exercised the normal Next development server with the public sample. The first supplemental check blocked the local Next reload socket and stalled on the homepage. Allowing only the loopback `/_next/hmr` socket in that diagnostic confirmed both workers ran and the photo stayed on device. The production check still blocks all sockets. Temporary servers stopped.

### 2026-12-25 · D181–D186 isolated Python face recheck

- Tested the [independent recheck](../decisions/2026-12-25-face-recheck-evaluation.md) on the uncommitted Luna worktree at base `0792b86`. Used Python 3.13.7 in a separate environment outside Git with MediaPipe 1.5.0, NumPy 2.5.5 and Pillow 13.0.0. `pip check` passed. Both runtimes used the bundled face model. The test harness takes only the approved public sample, variants of that sample and synthetic fixtures. It recorded aggregate counts and times without saving pixels, identifiers or landmark output.
- `npm test` passed 153 tests, including seven new checks for the 96-pixel and 0.50 overlap edges, count and ambiguity before quality filtering, cue handling, one bounded process per batch, malformed responses, simulated timeouts and withholding failures. Four Python tests passed for cue thresholds, ties, cropping and binary input framing. `npm run lint`, `npm run build`, `npm run typecheck` and all 12 `npm run test:browser` configurations passed. Loopback GET reported `vision: false`. Eligibility, preflight and Wrapped POST probes with no photos were each rejected with 422 and no-store.
- The first `npm run test:mediapipe` comparison ran alongside the full browser suite. The one-photo Python process hit the ten-second cap. The harness withheld that result without retry. Recheck times in seconds were 9.419 for five copies, 9.915 for the group, 6.015 for tilt, 6.732 for EXIF rotation and 7.176 for the blank, which was rejected as intended. A separate no-photo diagnostic measured 5.438 s importing MediaPipe and 0.468 s creating and closing the face task. This does not isolate the cause of the first timeout.
- A separate repeat with other suites stopped and caches already populated passed all six comparisons. Each row used a fresh Python process. Each preparation time covers the existing Node PNG normalizer before the face deadline starts.

| Fixture | Preparation | Face recheck including startup | Outcome |
| --- | ---: | ---: | --- |
| One public example | 1.041 s | 7.087 s | Accepted |
| Five copies | 3.323 s | 6.600 s | All five accepted |
| Two-face composite | 1.458 s | 7.666 s | Selected second face matched |
| Tilted version | 0.546 s | 7.298 s | Accepted |
| EXIF rotation | 1.286 s | 6.593 s | Accepted |
| Blank | 1.087 s | 6.905 s | No face, withheld |

- For all nine accepted selections in the repeat, overlap rounded to 1.000 and framing and brightness agreed. No expression was confirmed on these fixtures. Positive expression rules have synthetic coverage only. All 18 normal on-device pose checks across both runs finished inside two seconds. The slowest was 1.320 s in the first run and 0.731 s on repeat. The deliberately unavailable pose model in each run preserved the face. The Python comparison excludes pose.
- One public adult sample, repeated copies and variants cannot establish general detection accuracy, phone performance or dependable deadline compliance on a host. Keep the ten-second limit under review. This comparison did not include real user submissions, safety screening or generation. Servers stopped, no app connection to the Python worker, no live Luna calls or spend.

### 2026-12-25 · D187–D191 isolated startup comparison

- Ran the [paired comparison](../decisions/2026-12-25-face-startup-comparison.md) on the uncommitted Luna worktree at base `0792b86` with `FACE_RECHECK_STARTUP=1` and the existing Python 3.13.7 / MediaPipe 1.5.0 environment. Used only the approved public adult example and five copies. The Chrome fixture pass finished before timing. No other project suites ran during the 36 batches.
- Each trial times the final simulated screening step through the checked result in milliseconds. It excludes browser review, prior screening, normalization and generation. The ten-second face deadline begins at Python launch, which follows the wait in sequential mode. Three adjacent pairs per condition alternated the leading mode. Durations and differences are independently rounded from unrounded readings.

| Photos | Wait | Sequential trials (ms) | Early trials (ms) | Sequential median (ms) | Early median (ms) | Saved (ms) |
| ---: | ---: | --- | --- | ---: | ---: | ---: |
| 1 | 0 s | 6779, 4496, 3738 | 4749, 4631, 4809 | 4496 | 4749 | -252 |
| 1 | 2 s | 6897, 8702, 8418 | 5304, 6263, 5789 | 8418 | 5789 | 2630 |
| 1 | 6 s | 12953, 11985, 14396 | 7126, 7564, 7343 | 12953 | 7343 | 5610 |
| 5 | 0 s | 7259, 7965, 8800 | 7031, 6667, 8847 | 7965 | 7031 | 934 |
| 5 | 2 s | 9284, 8786, 10535 | 7196, 6657, 8616 | 9284 | 7196 | 2088 |
| 5 | 6 s | 11618, 10954, 12700 | 7441, 7911, 7414 | 11618 | 7441 | 4177 |

- **D190 passed.** At a two-second wait the median saving exceeded one second for each size. Every accepted selection matched the original browser target, and all ordered cues agreed. All 36 completed with zero timeouts. With no wait, early startup was 252 ms slower for one photo. Variation between processes contributes to the apparent savings, including differences larger than the simulated wait.
- The blocked, cancelled and stalled five-photo cases each sent zero bytes in both modes. Sequential launched no process. Early launched one process per case and closed it without input. The stalls took about ten seconds. These checks use simulated screening and do not establish the behavior of a live service. The first D186 timeout remains relevant for cold starts and competing work.
- Chrome's nine ordinary pose checks completed within two seconds (maximum 585 ms). The deliberate missing-model test kept the usable face. Python still omits pose.
- `npm run test:mediapipe` in startup mode, all 161 Node tests, six Python tests, lint, typecheck, the production build and the 12 simulated Chrome configurations passed. Route probes reported `vision: false` and rejected all three POST actions with 422 and no-store. Temporary servers stopped. The app has no link to the test adapter. No user uploads, live Luna requests, charges or repository settings changes.
- Recommend evaluating early startup against actual host limits and realistic safety timing before integration. There were only three pairs per condition and no competing project test suites. This result does not establish production performance.

### 2026-12-25 · Initial photo safeguards

- Updated the [initial plan](../decisions/2026-12-25-initial-screening-scope.md) on `codex/luna-wrapped` at `0792b86`. Documentation only. All 161 Node tests passed with `npm test`. The production service reported `vision: false` and rejected submission requests without reading their bodies. Simulated screening failures still stopped dispatch. No real uploads, provider requests or spending.

### 2026-12-25 · D200–D204 sitewide stop in the local mock

- Tested [mock stop and recovery](../decisions/2026-12-25-mock-emergency-stop.md) on local `codex/luna-wrapped` at `0792b86`. Remote main matched and had no branch protection. Recommend requiring PR review. No Git settings changed.
- All 166 Node tests passed, including five [stop tests](../../tests/emergency-stop.test.ts) across workers sharing one store. Covered unused grants, interrupted body reads, challenge and detector stalls, immediate restart, retention of the session cookie and quotas, and late responses. A pending request kept its simulated 20,000-microdollar reservation. A verified late cost settled once at 6,000. Unknown usage kept the hold. No stopped report was returned.
- Lint, typecheck, build and the full Chrome suite passed across six sizes and both motion modes. After hardening paused availability and handling incomplete error bodies, reran Node, lint, typecheck, build and the affected Chrome flows at 390 × 844 with reduced motion. Both 503 and 409 stop replies cleared permission even with truncated JSON. Chrome kept selected faces and the manifest, waited for explicit Continue and repeated eligibility and preflight. Ordinary errors kept their existing behavior. The owner accepted both phone states under D204.
- Production probes on loopback returned `vision: false` and uncached 422 responses for eligibility, preflight and wrapped. Temporary servers stopped. Used synthetic files and test responses only. No live generation, provider requests, new screening service or spending. Cross-process cancellation remains untested.

### 2026-12-25 · D205 and D207–D211 local problem reporting

- Tested the [local dialog](../archive/decisions/2026-12-25-local-problem-form.md) on uncommitted `codex/luna-wrapped` at `0792b86`. GitHub main matched and remained unprotected. Recommend required PR review. No branch settings changed.
- `npm test` passed all 166 Node tests. Lint, typecheck and the production build passed. Fixed an async callback in the new browser test before running the complete Chrome suite at six sizes and both motion settings. Reran the affected flow on the final build with a focused Close button associated with the completion message. These checks cover the DOM and keyboard behavior. No screen reader was tested.
- The [Chrome harness](../../tests/wrapped.browser.mjs) checked all four categories, the empty initial state, optional text, truncation at 500 characters, draft clearing on Escape and test submission, focus return and a successful subsequent mock photo submission. Selections and permission survived. No HTTP request occurred during reporting. Cookies, local and session storage and IndexedDB were unchanged. The form was absent on the non-loopback preview and during eligibility. The owner accepted the portrait, landscape and completion states.
- Loopback production probes returned `vision: false` and 422 with no-store for eligibility, preflight and wrapped. Temporary servers stopped. Synthetic files and simulated services only. No GitHub issue, delivery, live generation, user photos or spending.

### 2026-12-25 · D206 and D212–D218 offline Luna SDK

- Tested the [offline adapter](../decisions/2026-12-25-offline-luna-adapter.md) as uncommitted changes on `codex/luna-wrapped` at `0792b86`. The initial check found the same local and GitHub main and no main protection. Required review remains recommended. No Git writes.
- Installed the approved exact SDK with scripts disabled. All tests used local dependencies and synthetic data. `npm test` passed 180 of 180 tests, including 14 new SDK tests. `npm run lint`, `npm run typecheck` and `npm run build` passed. Fixed a test hook typing issue and reran the stop checks after ensuring a buffered late response can settle its hold.
- The [request tests](../../tests/luna-request.test.ts) captured one serialized POST per accepted batch through the real SDK and a required in-memory responder. Checked one and five ordered PNGs against the screened bytes, auto detail, exact quiz and cues, all four attraction choices, strict schemas and replay rejection. No global fetch calls. No SDK in the built photo route dependency trace or offline adapter markers in browser or server JavaScript.
- The [reply tests](../../tests/luna-adapter.test.ts) checked dated snapshots, invalid dates, provisional and inconsistent usage, refusals, truncation, invalid reports, dropped connections, redirects, 429 and 5xx failures. An exact 1 MiB response passed. Extra bytes, mismatched lengths, invalid UTF-8 and malformed JSON failed. A simulated 8,001 input and 2,001 output tokens cost 2,001 microdollars including 800 reasoning tokens already in output. The [cancellation tests](../../tests/luna-cancellation.test.ts) checked the controlled 30-second deadline, caller abort and sitewide stop before and during dispatch. No automatic retries.
- Ran the complete [Chrome suite](../../tests/wrapped.browser.mjs) on a loopback production server, with external DNS resolution blocked in Chrome. All six viewports passed with both motion preferences. Checked preview, local review, reporting and simulated playback. The production route returned `vision: false` and rejected eligibility, preflight and wrapped with uncached 422 responses. Temporary server stopped. No provider calls or billed usage. The approved SDK installation preceded offline testing. Live service compatibility, costs and quality remain unverified.

### 2026-12-25 · D219–D227 offline comparison and repeated writing

- Verified the [nine examples](../decisions/2026-12-25-offline-writing-evaluation.md) on the local, uncommitted `codex/luna-wrapped` worktree at `0792b86`. D219 kept the previously tested distinction between unknown usage and an exceeded bound.
- Inspected the seven drawings in memory. The close-up averaged 192 on a 0–255 brightness scale. The five gym shots averaged 127–128, with the watch in Photo 3 only. The bedroom averaged 133 with the phone partly under the book. Face selection, pose absence, screening, provider replies and usage were simulated. No user photos or live calls.
- Ran the real SDK with an in-memory responder, the service parser and the playback parser. Each set produced byte-identical requests across three different fixture replies. Each reply retained its own scores, original lines, role, candidate, scene and citations on replay. The owner reviewed the score captions and kept the examples for testing only.
- Both parsers rejected the missing crop, moved citation and reversed phone/book relation. A deliberately false watch observation with a matching citation passed the application consistency check and failed the independent drawing check. No live recognition, writing quality or rate was measured.
- Two duplicate-writing regressions failed before the parser change. All 17 story tests and all eight comparison tests passed after the fix. The two catalog entries with the same title remain valid. `npm test` passed all 190 tests. Lint, typecheck and production build passed.
- Ran the complete [Chrome harness](../../tests/wrapped.browser.mjs) against a loopback production build with external name resolution blocked. All six sizes passed in both motion modes. Chrome used its existing synthetic playback cases. The nine new replies exercised the browser parser in Node. Route probes returned `vision: false` and uncached 422 responses for eligibility, preflight and wrapped. The temporary server stopped. Live spend remained US$0.

### 2026-12-25 · D236–D241 offline rehearsal

- Ran all four [rehearsal cases](../decisions/2026-12-25-offline-rehearsal.md) locally on the uncommitted `codex/luna-wrapped` worktree at `0792b86`. The official SDK serialized requests into an in-memory fake with global fetch disabled. Seven original drawings plus the two adjusted gym frames supplied twelve image positions across the four cases. The fixed profile, screening, face regions, usage and written reports were synthetic. No real uploads, external calls or spending.
- Verified the 94/12/53/12 Cheater Score sequence, full-frame order, both parsers, replay and source checks. Compared gym images by pixel. Only the watch area in Photos 3 and 4 changed. The copy and sources moved together. A false numbered claim stopped the second case. A malformed first reply withheld all four. The partial page omitted rejected content and diagnostics. Missing watch evidence yielded an inconclusive comparison.
- The writer refused a destination inside a parent Git repository. Generated a fresh standalone page in the approved private folder outside Git and verified its access permissions. A restricted host blocked junction creation. Separated directory-link checks from direct checks and reran the full suite with real junctions and an external temporary folder. All 199 Node tests passed with zero skips. Lint, production build and typecheck passed.
- The [review browser checks](../../tests/luna-review.browser.mjs) passed on the final file at 1440×960 and 390×844 with networking disabled. Verified case switching, photo selection, clickable citations, request and story details, checklist thresholds and tab-only progress. A reset regression left the old verdict visible. Fixed it and verified both reset and reload on both sizes. The owner accepted the layout. The writing verdicts remain manual.
- The production Chrome harness passed six viewports in both motion modes. The loopback server returned `vision: false` and 422 with no-store for eligibility, preflight and wrapped. The temporary server stopped. This rehearsal cannot verify live model quality, provider acceptance, account limits or real prices.

### 2026-12-25 · D242–D245 revised rehearsal examples

- Updated six lines in two [synthetic reports](../../tests/luna-examples.ts) on `codex/luna-wrapped` at `0792b86`. The owner accepted both revised examples. Preserved the four score triples in order (94/16/89, 12/91/8, 53/54/46, 12/91/8). No prompt, fallback or production code changed.
- Generated a new [four-case review](../decisions/2026-12-25-offline-rehearsal.md) outside Git with the offline SDK fake. Compared both pages in full. Only the six approved lines and two reply byte counts differed. Both gym panels matched byte for byte. Verified restricted file access and the original page checksum. The new checklist starts unanswered.
- All four automatic cases passed. All 199 Node tests passed without skips, including the nine-example comparison and filesystem checks. Lint, production build and typecheck passed. Offline Chrome verified the review at 1440×960 and 390×844. Inspected the expanded stories at phone width.
- All six production playback sizes passed in both motion modes. The loopback photo route returned `vision: false` and 422 with no-store for eligibility, preflight and wrapped. The temporary server stopped. The shipped build contained no revised example copy and its route trace excluded the offline SDK. Zero provider calls, zero token-count requests and US$0 spent. Live writing quality remains untested.

### 2026-12-25 · D250–D259 isolated writing and playable reports

- [Decision log](../decisions/2026-12-25-luna-workshop.md). Tested the uncommitted worktree on `codex/luna-wrapped` at `0792b86`. No account or billing access, app API requests to OpenAI, provider token counts, real challenges, user uploads, publications or paid service changes. The app spent US$0. Codex processed synthetic inputs in its own sessions. No writing sample or packet is stored in Git.
- Used a fresh GPT-6 Luna session for the close-up. The first unassisted gym and bedroom submissions failed on an excessive caption length and misplaced citations. Both were withheld. Added a local draft checker and used separate assisted sessions for the remaining cases. No change to the approved app prompt or schema. Compared 24 exported files against the supplied inputs. Four reports passed both validators. Both gym writers found and cited the watch on the correct image. The comparison cannot measure API compliance or guarantee writing quality. Human review still matters, particularly score coherence and repetitive structure.
- Built the [standalone player](../../tests/run-luna-player.mjs) outside Git. Chrome exercised all four reports, ten cards, paused references, replay and keyboard return at 390×844, 844×390 and 1440×960 with external networking blocked. Verified preview and downloaded PNG bytes at 1080×1920, 1080×1350 and 1080×1080 for the first case. The separate production browser suite passed all 12 viewport and motion combinations before the runtime header change. The route returned `vision: false` and uncached 422 responses for eligibility, preflight and wrapped.
- Passed 222 Node tests without skips, six Python tests, lint, typecheck, production build and a second build after the loopback header change. Mock count requests covered all 12 image positions. At the injected input boundary the modeled total was 76,384 microdollars against 80,000 held. No live account access or real token count. Challenge tests used fake transports.
- During earlier checks startup sometimes exceeded the face deadline. A compressed WASM transfer took 5,357 ms during contention. With the final header the local loopback probes took 92–138 ms. A non-loopback Host header retained gzip. Load conditions differed. On this computer the final real Chrome review took 2,427 ms for one and 2,988 ms for five. Optional pose returned on the positive cases. A blocked pose did not block a valid face, and an unavailable face model offered recovery.
- In the [service bridge](../../tests/face-service.mjs) the approved public sample and composites passed the real Python comparison for one, group and five (6,762, 4,705 and 5,023 ms). Each accepted set reached one SDK fake and replay parsing. Denying the final screen led to zero image bytes in Python and zero SDK requests. Physical mobile and production hosting performance remain open.

### 2026-12-25 · D260–D268 one owner-initiated personal report

- 237 Node tests passed without skips. Six Python tests, full ESLint, TypeScript, the production build and whitespace checks passed. The SDK preserved all 20 schema variants in offline conversion.
- All 12 Chrome playback configurations passed. The ordinary build reported vision off and rejected eligibility, preflight and upload. Browser bundles contained no provider endpoint, private path, key variable or Python configuration marker.
- The [recovery harness](../../tests/personal.browser.mjs) passed after correcting the retry test to wait for a new detection and reconfirm permission when a changed result requires it. Covered missing configuration, review, permission reset, invalid code, failed selection, local retry, uncertain lock and mock success.
- The [isolated loopback test](../../tests/personal-loopback.mjs) used the approved public sample, actual local HTTP handler, real browser workers, decoding and Python. No POST preceded the simulated Generate action. Three successful local requests led to one SDK count and one report with an injected provider, then the real Wrapped intro and a closed test allowance.
- The separate production MediaPipe run reviewed one image in 2,574 ms and five in 4,080 ms on this computer. Pose completed for positive fixtures. A simulated missing pose preserved the selection. The local Python service comparison took 7,033 ms for one, 3,130 ms for a group and 4,684 ms for five. A final simulated denial sent no image bytes to Python and made no SDK request.
- The private launcher bound only to IPv4 loopback. GET checks verified its page, missing-key state and denial of private files. No credentials, report contents, codes or private images are recorded here. No live count, generation, account query, grant verification or expenditure was performed. [Owner-only procedure](../workflows/LOCAL_SETUP.md#owner-only-personal-run).

### 2026-12-25 · D269 original and converted photo limits

- All 72 focused Node tests and six Python tests passed. A valid 12 MiB still passed the picker and server decoder. Both rejected one extra byte. The Node face worker admitted an exact 60 MiB batch and rejected the next byte before launch. Python verified the configured ceiling and exact aggregate arithmetic on a reduced fixture.
- The production build, ESLint and TypeScript passed. After a timeout and a false stop on an empty accessibility alert, the test now waits for the upload within the existing app deadlines and distinguishes actual form errors. The offline loopback used the approved public PNG with padding that leaves its pixels unchanged. Chrome rejected 12 MiB plus one byte, then took the exact 12 MiB photo through real local workers, Python and a fake count and report to Wrapped. The owner’s server and allowance were separate from this test.
- The private launcher was restarted on IPv4 loopback with the same private state directory. Provider acceptance of a full batch was not tested. No agent-initiated count or generation.

### 2026-12-25 · Local subject selection (D270–D280)

- The production build, ESLint, TypeScript and all 230 Node tests passed. Offline SDK checks covered unmarked single suggestions, group centres, manual points with or without detections, invalid coordinates, changed manifests and inconsistent framing. The count and generation payloads used the same locations.
- With the approved public sample, the browser Face check used one worker and took 1.97 seconds for one photo and 3.54 seconds for five on this machine in the first run. Blank, blocked-model, tilt, rotation and group cases passed. The demo needs no Python interpreter. A separate opt-in historical comparison also passed with fixtures and a fake provider.
- The first Wrapped run exposed a test using an obsolete worker index. After matching the retained photo by file and worker kind, Chrome passed all 12 size and motion combinations. The ordinary endpoint returned disabled status and rejected eligibility, preflight and upload with uncached 422 responses. Intercepted personal recovery passed, as did the disposable loopback with an exact 12 MiB public file, a fake count and a fake report. No personal input, external API request or spend.
- D279 changed tap handling inside a selected ring. Rebuilt and reran the Chrome review with real touch events for automatic and group choices. Both off-centre taps placed the marker at the requested position, revoked permission and blocked Continue. Choosing the number restored the suggestion.
- The private launcher on 127.0.0.1 returned the Face model and 404 for the removed Pose model. The previous allowance remained used. No live subject decision was tested. The owner directed the website to flag affected photos before either transfer. This remains a separate change.

### 2026-12-25 · Local person detection before either transfer (D284–D289)

- The [local selection policy](../decisions/2026-12-25-person-check.md) uses the pinned EfficientDet-Lite0 int8 asset alongside Face in one worker. All 235 Node tests passed, including model integrity, the inclusive 0.50 cutoff, bounds, stale choices, missing detections, hidden faces and group choices. The production build, ESLint and TypeScript passed.
- In the first real-model Chrome run, the public sample yielded one face and one person. With the face covered, one person and zero faces remained. A blank frame yielded no matches. With a missing model and no positive evidence, review required a retry. With a matching remaining model, review still worked. One photo took 1.88 seconds and five took 2.41 seconds in that desktop run. After sharing the exact threshold between model configuration and region checks, these cases passed again at 1.88 and 3.46 seconds. These desktop examples cannot establish accuracy or mobile performance.
- In the disposable private launcher, a mixed batch containing a blank image and a valid 12 MiB file stopped before any POST or simulated OpenAI count. Removing the blank preserved the valid selection through fake counting, generation and playback. The intercepted session rejected a background point, accepted a corrected one and verified that person boxes stayed out of the manifest. The browser checks included a direct submit attempt while blocked, keyboard selection, an extra person with only one numbered face, and unchanged selections on the other photos. The owner approved the numbered rings and inline warning.
- All 12 Chrome viewport and motion combinations passed, including Wrapped playback and sharing checks. The ordinary route reported disabled and rejected all three test POST types with uncached 422 responses. The refreshed private server on IPv4 loopback served Face, the person detector and its license. The removed Pose model returned 404. The existing allowance remained closed. Tests used local assets and fixtures only. No personal photos, OpenAI calls or live spending.

### 2026-12-25 · Repeatable private reports

- [D270, D273 and D290](../decisions/2026-12-25-repeat-luna.md) replace the code and one-attempt restriction. Production build, lint, typecheck and all 242 Node tests passed. Fixed Windows test cleanup by closing database handles before removing isolated test directories. Coverage includes old-attempt migration, restart, shared reservations, UTC rollover and unresolved charges.
- A disposable Chrome loopback test blocked an empty photo before transfer, retained a 12 MiB sample and completed two deliberate reports in one session against an injected provider. An age change required a fresh report and new confirmation. Intercepted browser checks passed for unsupported and corrected selections, denied requests, recovery, lost responses without resubmission and playback.
- The dedicated launcher returned ready and served the homepage and both detector assets on IPv4 loopback. Pose returned 404. The previous unresolved attempt was carried forward once. The old marker remains intact. Application sources and built client assets contained no owner-code prompt. The ordinary Next route stays disabled.
- No personal photos were used for these checks. No provider request, account lookup or live spend was initiated. Actual project access, pricing, grants and live report quality remain unverified.

### Full-resolution private count deadline

The owner approved one live synthetic count with generation blocked. It returned a valid count. No personal input was used. The original failure occurred before generation and its network or provider cause remains unknown. The owner chose a longer deadline and full resolution.

The production build, lint and typecheck passed. A three-image offline service probe reached generation exactly once after a 46-second simulated count delay. Separate tests verified a valid three-image reply, released reservation after connection loss and no retry. Reduced-concurrency suite results were 243 passed, one skipped because the temp path was inside Git and one assertion missing the concurrent decoder change's 12-second timer. The corrected assertion and both private regression tests passed together on rerun. No full rerun after that adjustment. The restarted loopback launcher reported ready.

### 2026-12-25 · Adaptive PNG and five-photo review

- [Photo preparation decisions](../decisions/2026-12-25-photo-preparation.md) cover the camera JPEG exception, conversion time limits and recovery. Adaptive filtering reduced the previously rejected full-resolution PNG from 21,133,472 to 15,279,453 bytes. The upright pixels matched the previous conversion. A 12-second timeout appeared under load, so the private conversion now allows up to 30 seconds per photo within 60 seconds for the batch.
- All five supplied photos passed separately in the offline service checks. The combined Chrome test used the five original files, real local detectors, an isolated launcher, an in-memory budget and a fake provider. Three automatic choices, one tap on a detected person and one explicit group choice reached playback. Only the two explicit choices carried a subject point. The camera JPEG above 16 MP used a 1,536 × 2,048 full-frame copy. Four photos kept native resolution. The prepared batch totaled 36,828,405 bytes. Count and generation received the same ordered PNGs. No external requests or spending.
- Regression checks covered an over-limit photo, combined size, timeouts, selection retention, new permission, count-only recovery and a lost result with no automatic resend. The ordinary Next route rejected all three upload actions. All 247 Node tests passed with two workers and temporary storage outside Git, including the corrected deadline assertion. Type checking, lint and production build passed.
- On the final build the five-file browser test reached playback again. A separate loopback run checked an oriented high-resolution JPEG, blocked a mixed invalid batch and completed two explicit reports using the retained 12 MiB sample. The restarted private launcher reported ready on 127.0.0.1:4173 and served the updated upload bundle and both local models. Real Luna delivery and grant eligibility remain unverified.

### 2026-12-26 · Mixed consumer stills and compact private reports

- Baseline Chrome accepted only four files from one of the three initial sets. The omitted camera JPEG exceeded the old 12 MiB limit. The [updated picker and report contract](../decisions/2026-12-26-consumer-stills.md) accepted all 15 supplied originals. The largest file exceeded 33 MiB. The largest frame was about 49 MP.
- Six five-photo sets used every original twice in different positions. Two more sets concentrated on group selections and large originals. All eight reached Wrapped in an isolated production-build Chrome session at 390 × 844. For all 40 placements, the test clicked the intended person's position in the upright preview, checked each coordinate within 1.2 percentage points on both simulated SDK requests and compared oriented image samples with the original. The ordered PNG digests matched between count and generation. No names, coordinates, image digests or test photos were saved to the project.
- On the final build the two focused sets also traversed all ten cards. Each of the five source buttons opened the corresponding reviewed photo. Decoded pixels matched across review and the local viewer. Both runs still had exactly one simulated count and one simulated generation. The test used local model assets, synthetic questionnaire data and replies, a temporary server, an in-memory allowance and a blocked external network. No live provider usage or API cost. These tests establish selection and transport behavior. They cannot verify a live writer's visual attribution or prose.
- Chrome passed the independent detector suite, including no detections on a dim silhouette, unavailable model assets, blank rejection, covered faces, groups and rotation. Separate private tests exercised the prepared JPG, PNG, alpha WebP, AVIF and GIF previews, a retained 12 MiB file, two deliberate submissions, refusal and incomplete-report notices, permission recovery and no automatic retries. BMP checks used generated pixels. HEIC/HEIF checks covered synthetic headers only. Native HEVC decoding remains browser dependent.
- All 260 Node tests passed with two workers. After the final review and prompt clarification, 39 focused tests passed again. Production build, typecheck, lint and the repeated loopback test passed. The ordinary Next route rejected each POST action. The private launcher restarted at 127.0.0.1:4173 and served the current page, upload bundle and both local models. Local and remote main were at 0792b86. GitHub reported main unprotected. Recommend requiring PR review before merging.

### 2026-12-26 · Eight live private batches

- The owner confirmed adult participation, permission to transfer the reviewed full frames and test answers, and grant-only coverage for this exercise. All eight sets of five drawn from 15 originals completed a real Luna Wrapped in Chrome via the private launcher. Each successful run had both candidate pools, ten cards, five reviewed photos and seven populated summary fields. The table uses the final successful playback for each set across [successive corrections](../decisions/2026-12-26-consumer-stills.md). Attempts include deliberate retests. Token counts describe only the listed success.

| Batch | Attempts | Cards | Source links opened | Distinct photos cited | Input tokens | Output tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 10 | 21 | 5 | 20,239 | 642 |
| 2 | 2 | 10 | 18 | 3 | 18,646 | 644 |
| 3 | 3 | 10 | 21 | 5 | 15,326 | 703 |
| 4 | 2 | 10 | 20 | 5 | 15,818 | 698 |
| 5 | 1 | 10 | 18 | 5 | 20,081 | 742 |
| 6 | 2 | 10 | 14 | 5 | 18,342 | 651 |
| 7 | 2 | 10 | 14 | 5 | 15,459 | 645 |
| 8 | 1 | 10 | 21 | 5 | 20,915 | 719 |

- For all 40 placements the checks compared the selected point on both outbound requests with the intended position in the upright original, within 1.2 percentage points per axis. Oriented image samples were compared with the originals. The ordered PNGs matched byte for byte by digest between count and generation. The 147 links opened the corresponding reviewed photos by decoded pixels or file digest. One earlier canvas comparison interrupted the sixth test. A separate local check could not reproduce a wrong photo. The repeated live run checked the underlying files successfully.
- Visible cues were reviewed by category against the marked person and setting. An ambiguous group prop in batch three prompted a stricter rule and a new run that used the selected person's gesture. These checks assess visual attribution. They cannot establish identity across photos or independently verify every generated statement.
- Of 15 deliberate submissions, nine passed playback, one stopped at the source comparison and five were withheld by validation. The first two failures involved text spacing or line breaks. The others involved conflicting partner pronouns, a rejected score line and a role title from the wrong pool. The precise score-line violation was undetermined. The formatter now accepts Unicode line and paragraph separators as spaces. Instructions were tightened without weakening content checks or adding automatic retries.
- All 15 counts and 15 generations used the live provider. All new reservations settled. Modeled usage including retests was US$0.038092, bringing the local cycle total from US$0.067806 to US$0.105898 with two older holds unchanged. The estimate uses provider usage and local rates. Billing was not independently verified. Automatic approval review blocked a retest before transmission because the proposed limit excluded previous spend. The revised check included the whole ledger and the new hold under US$0.16.
- All 261 Node tests passed before the last prompt changes. The final targeted run passed 53 tests, lint and type checking. The production build and desktop and mobile Chrome checks passed, including a selection near the edge of a wide group photo, replay and an opt-in PNG. The public route rejected all three POST actions with 422. The restarted private launcher reported ready on 127.0.0.1:4173 and served the current page and bundle.

### 2026-12-26 · Wrapped playback performance

- The [audit](../features/wrapped/PERFORMANCE.md) compares the production Chrome player before and after the fixes. Each profile navigated through 18 card changes with five synthetic 2,048 × 2,048 files. The test checks the exact card sequence, the previous card's inert state, the compact transition, a mid-transition change to reduced motion and release of all five portrait URLs on close. No live report request was made.
- The full browser suite passed 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 900 × 1440 and 1440 × 900 with both standard and reduced motion before the final small-screen return adjustment. Coverage included hold, replay, multiple photo labels, keyboard navigation, touch and mouse drops, wrong drops, full-frame view and PNG export. The final build passed the rapid and settled navigation benchmarks.
- Node ran 261 checks. Of these, 260 passed and one skipped. Both files with conditional skips passed all 21 checks on a separate run with an external temporary directory. Lint, type checking and the production build passed. No live spending. Main and origin/main were at 0792b86 and GitHub reported main unprotected. Recommend requiring PR review.

## Affected files

Personal launcher, app/, lib/, tests/ and the vault

### 2026-12-28 · Nine-card ending

The production build and 16 story tests passed. All four synthetic reports completed offline playback in Chrome at 390×844, 844×390 and 1440×960. The partner now leads directly to the summary. Replay, photo citations and three PNG download checks passed.

### 2026-12-28 · Long replies and exports

Production Chrome passed all six viewport sizes in standard and reduced motion. The 390×844 reduced-motion fixture filled all eight 160-character prose fields, two 40-character titles, the 48-character venue and the 60-character alibi. The joined partner reveal fit without scrolling. The caption and citations remained reachable on the chat and map. All three PNG sizes kept text clear of the footer. Story summaries retained the full score line with and without a photo. Offline checks at 320×568 and 568×320 also reached the last line with maximum-length content.

### 2026-12-28 · Private writing review

The old prompt cut the first score off at 90 characters and repeated a visual joke. The revised brief and compact schema were evaluated with three to five photos per batch, covering all 20 consented inputs across completed reports. The last three- and five-photo runs displayed all seven reveals with a single requested candidate and with both candidate pools. Neither needed scrolling at 390×844. Each showed a complete opening, a readable check-in and a distinct final observation. Earlier drafts sometimes reused the same joke, mentioned an unselected premise or added an invented name. The final guidance addresses those failures. Visual relevance, natural dialogue and humour still require human judgment.

Of 22 attempts including the baseline and intermediate experiments, 14 reached playback. Two connections failed during counting, three lost confirmation after dispatch, two high-effort reports ended incomplete and one reply failed validation. Unknown costs stayed debited. The local ledger increased by US$0.116072, including three US$0.02 reservations for unconfirmed usage. No automatic retries or budget resets. Only aggregate evidence belongs here.

All 262 Node tests passed with a temporary directory outside Git. Type checking and lint passed. The offline Chrome player completed four synthetic reports in all three sizes, including the score question, citations, replay and downloads.

## 2026-12-29 · Reviewed stories on codex/reviewed-stories

Draft [#23](https://github.com/paddybanerjee09/the-red-flag/pull/23) branches from deccbc35 with #21 merged. #20 remained separate. The tracked wrapped-humour record is untouched at revision 89. Its revision 90 housekeeping is cleanup_pending on #22. Keep this work queued behind that cleanup. Main requires one approving review and dismisses stale approvals.

- Type checking, lint and production build passed. All 234 Node tests passed with four workers and an external temporary directory. Included strict high and low branches, refusal, no-op and targeted edits, invalid references, cancellation, full upload bounds, rolling windows, UTC boundaries, restart, racing ledgers and attempt 101.
- Production Chrome completed onboarding and both animated paths. The first build failed the long censored message in landscape. After the layout fix, the rebuilt player passed 320, 390, 768, 844 landscape, 1024, 1440, 1920 and the desktop zoom approximation. Tested reduced motion, focus, pause, full evidence viewing, replay and exported PNG bytes. The 320px invitation layout now keeps the evidence in view.
- The separate MediaPipe and personal browser checks, offline loopback, count, packet and four-case rehearsal and standalone review checks passed. These use synthetic inputs or a public fixture. One reviewed private player also passed 390×844, 844×390 and 1440×960 offline with checks for the current branch, photo viewer, replay and exported PNGs.
- Rapid navigation on production measured 119.4 fps with p95 13.9 ms at desktop and 65.3 fps with p95 34.8 ms on a 390px viewport with 4× CPU slowdown. There were 6 and 15 gaps over 50 ms respectively, with a 263.9 ms mobile maximum. Concurrent workload materially affected the test. No physical phone performance claim.
- Authorized folder dry run verified 100 of 100 files across 20 groups, 10 per expected band. No duplicate cases detected. Eleven unresolved frames excluded seven entire groups. Ten development cases (4 high, 6 low) and three holdouts (1 high, 2 low) were frozen before dispatch. At most 53 attempts and US$5.30 in holds for this plan. The synthetic rename test confirmed identical SDK count and generation bodies for both stages.

### Final checks and real Luna results

Production passed the full Chrome suite again after genuine touch swipes, painted PNG text and clipping assertions, selected photo checks and download fallback were added. The final build, lint, type checking and all 241 Node tests passed. The later performance trace measured 115.2 fps desktop and 67.5 fps at 4× CPU slowdown on a phone viewport. The latter still had 12 frames over 50 ms and a 451.4 ms maximum. The private and MediaPipe browser suites, loopback, packets, count rehearsal, offline review and standalone checks also passed. Live high and low player files each passed photo modal, replay and three-format export checks at 390×844, 844×390 and 1440×960.

The old ambition score had no comparable baseline. The first two-pass run is the development baseline. Each round used the same approved groups, profile and order. The third round froze both prompts and the validation contract for one holdout run. Each row shows counts of completed high and low predictions for the expected band. Medians and balanced accuracy use only completed cases. No automatic retries.

| Round | Expected high → high / low | Expected low → high / low | High range, median | Low range, median | Invalid / incomplete | Balanced accuracy |
| --- | --- | --- | --- | --- | --- | --- |
| First development | 0 / 4 of 4 | 0 / 3 of 6 | 12–18, 13 | 8–8, 8 | 1 / 2 | 50% |
| Second development | 0 / 0 of 4 | 0 / 4 of 6 | None | 9–22, 17 | 4 / 2 | Undefined |
| Final development | 1 / 0 of 4 | 0 / 4 of 6 | 76–76, 76 | 14–31, 18 | 4 / 1 | 100% |
| Holdout | 0 / 0 of 1 | 0 / 2 of 2 | None | 8–19, 13.5 | 1 / 0 | Undefined |

| Round | Generations | Input tokens | Output tokens | Reasoning included | Editor replacements | Seconds | Estimated USD |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First development | 17 | 50649 | 147935 | 88393 | 30 | 1073.1 | 0.086646 |
| Second development | 14 | 52581 | 181933 | 137164 | 23 | 1328.0 | 0.104122 |
| Final development | 15 | 45923 | 104778 | 76066 | 12 | 739.2 | 0.063882 |
| Holdout | 5 | 14761 | 25439 | 23770 | 5 | 211.4 | 0.016413 |

The ledger recorded 33 report attempts and 18 reviewed reports with zero refusals or new uncertain holds. The conservative local debit was US$0.271063, including count allowances. Report time includes private rendering. Actual provider invoicing may differ. The high class was especially affected by withheld drafts. Only 7 of 13 eligible groups produced a usable report on the final prompt. All seven agreed with their creative labels. No conclusion about real behaviour or general accuracy follows.

A label-blind sample review found visible support for the key details on both branches. Later openings used the scene directly. The strongest low callbacks tied a specific habit to its social consequence. The high message and alibi stayed together, though the type could repeat the opener. One demand caption suggested a stall while the series finished at a peak. Logic, immediate clarity, consistency, personalization and humour still need human review. The no-op and selective editor tests establish byte preservation. Raw writer drafts were not retained for retrospective comparison. Recovery, incomplete outputs and the high-branch completion rate remain open quality issues.

### Follow-up on withheld reports

The original ten rejected drafts have no detailed reasons. Five more writer replies exhausted the token budget. With synthetic examples we reproduced a false rejection of a complete sentence ending in a preposition and a conflict between asking for the exact excuse again and requiring distinct lines. Fixed both, retained rejection of dangling conjunctions and added stage and field diagnostics. Never infer the generated branch from a folder label when the writer is incomplete.

On the first four development cases in locked order, both expected-high cases passed with those changes. Two others hit 32,768 output tokens with just 4,572 and 3,343 reported reasoning tokens. We withheld both. To investigate the remaining failures the private evaluator now counts visible message and whitespace bytes on incomplete replies. It keeps no text from those replies.

A second change makes the writer and editor share one setup across the two high alternatives. The first real reviewed high report passed standalone playback, replay and PNG checks at 390×844, 844×390 and 1440×960. Type checking, lint, production build, 258 Node tests, synthetic count checks and offline private loopback passed. These include consistency, independent copies, single-pool and two-pool coverage, and an incomplete-response test excluding untrusted metadata and reasoning.

### Compact output and clue checks

The single-setup development round improved completion from 5/10 to 8/10 on the same groups, including all four expected-high cases. Two writers stopped at the 32,768-token ceiling with 10,262 and 3,562 reasoning tokens. Whitespace accounted for 22,426 of 22,900 and 29,126 of 29,619 visible UTF-8 bytes. Both were withheld without an editor or retry. No other validation errors or refusals occurred in the round.

One reviewed story named the answer in the second clue. Others reused a premise without giving it a new consequence. The next contract requests minified JSON, puts each branch literal before its score and uses a separate editing brief. Check each clue against its own partner title after editing. Preserve both candidate pools and the original score ranges. Lint, TypeScript, production build, 261 tests, the real local person detector and the browser matrix passed during the investigation.

### Consumer JPEG intake

Five supplied JPEGs failed before pixel decoding because the picker required the end marker at the end of the file. All five had a Samsung capture metadata trailer. After bounded removal in the picker, all five passed strict validation, normalization and the isolated Chrome picker with the exact original JPEG bytes through the end marker. No provider calls used these files. Two required a manual selection. A group could still yield one automatic suggestion, so verify it before continuing. The three synthetic [capture tests](../../tests/samsung-still.test.ts) cover intact input, invalid records, broken boundaries, mismatched types and motion or animated attachments.

### Local checks and the expanded output ceiling

Two local preflights returned technical failures and a changed selection. Neither reached the provider. A longer bounded folder-only worker deadline restored the approved split with all 100 originals normalized. The interactive detector keeps its previous deadline. All twelve vision checks passed. Retain the same profile, point map, approved groups and no automatic retries.

The owner requested a higher output limit. At 120,000 maximum input tokens, the count and input each cost at most 15,000 microUSD. At 40,000 output tokens the output costs at most 20,000 microUSD. This uses the full 50,000 per stage and 100,000 per report. The two-pass simulation confirmed that bound. The comparison uses the original four-case probe, with the same instructions as the preceding compact JSON round and a fresh locked contract. The original holdout stays closed.

### Sealed development follow-ups

All rounds used the same blinded development partition and photo order. A probe uses the original first four cases and contributes no independent sample. The original holdout stayed closed. The expected classes indicate creative direction. A writer with no complete branch has no prediction. Balanced accuracy uses completed cases in each expected class. The invalid column excludes incomplete and uncertain attempts. There were no refusals.

| Round | Expected high → high / low | Expected low → high / low | High range, median | Low range, median | Invalid / incomplete / uncertain | Balanced accuracy |
| --- | --- | --- | --- | --- | --- | --- |
| Probe | 2 / 0 of 2 | 0 / 0 of 2 | 73–78, 75.5 | None | 0 / 2 / 0 | Undefined |
| Shared setup | 4 / 0 of 4 | 0 / 4 of 6 | 68–79, 74.5 | 11–18, 18 | 0 / 2 / 0 | 100% |
| Compact JSON | 2 / 0 of 4 | 0 / 4 of 6 | 78–84, 81 | 18–24, 23 | 0 / 2 / 2 | 100% |
| 40,000 probe | 1 / 0 of 2 | 1 / 1 of 2 | 74–74, 74 | 18–64, 41 | 0 / 1 / 0 | 75% |
| 65,536 probe | 1 / 0 of 2 | 0 / 1 of 2 | 78–78, 78 | 28–28, 28 | 0 / 0 / 2 | 100% |

| Round | Generations | Input tokens | Output tokens | Reasoning included | Editor replacements | Seconds | Estimated USD |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Probe | 6 | 19,325 | 106,861 | 47,768 | 12 | 612.8 | 0.058264 |
| Shared setup | 18 | 50,377 | 186,044 | 129,450 | 37 | 1102.6 | 0.105631 |
| Compact JSON | 15 | 44,792 | 170,952 | 121,773 | 27 | 5836.4 | 0.096686 |
| 40,000 probe | 7 | 21,004 | 99,382 | 77,358 | 23 | 692.1 | 0.054949 |
| 65,536 probe | 4 | 11,596 | 37,510 | 36,241 | 10 | 1934.4 | 0.021657 |

Of 32 follow-up attempts, 21 completed both passes, 7 writers hit their output cap and 4 attempts had uncertain usage. Of the completed reports, 20 matched the requested story direction. Eleven reports took the high path, ten took the low path. The best full round completed 8/10 including 4/4 expected-high cases. The next completed 6/10 including 2/4 expected-high cases. A high result on an expected-low case in the 40,000 probe was retained.

The five capped replies with byte counters contained 97.9–99.8% whitespace. The earlier two caps predated those counters. The 40,000-token writer still exhausted the larger budget. The 65,536 probe returned one complete high and one complete low, each well below its limit. The two remaining writers lacked verifiable usage. Neither was repeated. One failure occurred before and one after aligning the HTTP dispatcher deadline. This cannot establish that the larger setting prevented truncation. Stop increasing allowances when a sealed round has no verified token-limit response. Keep unconfirmed stages reserved.

The follow-ups used 50 verified generations with 109 proposed replacements and an estimated US$0.337187 plus US$0.20 held. The full study used 65 attempts, 39 completed reports and 101 verified generations with US$0.608250 estimated and US$0.20 held. All amounts are local upper estimates. Elapsed time includes interruptions and repeated local checks during explicit resumes. Time at the provider alone is unknown.

For 21 completed follow-ups the average conservative charge was 0.97 cents per report, 1.26 cents for high stories and 0.64 cents for low. The writer averaged 0.48 cents with xhigh. The high-reasoning writer-only scenario was not run. A label-blind review found more distinct clue actions and clearer consequences, though some jokes reused a premise or tied unrelated settings together. A low opener still referred to the story. Both completed reports in the last probe passed playback, replay and PNG checks at 390×844, 844×390 and 1440×960. Production build, ESLint, TypeScript and 276 Node tests passed. The full browser matrix passed during the investigation.
