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

### 2026-12-12 · Vision preflight

- GitHub confirmed [#2](https://github.com/paddybanerjee09/theredflag/pull/2) merged into the intro branch at `ae0ef54` and [#1](https://github.com/paddybanerjee09/theredflag/pull/1) into main at `d12baa6`. The pending housekeeping draft #3 only proposes an idle record and index change.
- Git identity, full fsck, authenticated repository access, fetch and npm ping passed. Local main matched origin/main. Sandbox DNS and Git metadata writes required approved commands outside the sandbox. GitHub reported main unprotected with no active branch rules. No hooks or protections changed.
- Installed and locked Tasks Vision 1.4.0 match. All four public WASM runtime files match the package byte for byte. Both binaries validate. Model archive checks passed for six entries including five TFLite networks, ZIP CRCs and face geometry metadata.
- Branch creation from main, first commit, push and [draft #4](https://github.com/paddybanerjee09/theredflag/pull/4) creation succeeded. Six asset tests passed with Node 24.18.
- Five geometry tests passed for synthetic points, aspect correction, rotation, statistics, degenerate inputs and non-finite values.
- Seven [measurement tests](../../tests/measurements.test.ts) passed for all 19 rows, unavailable inputs, ambiguous groups, frame bounds, exposure, transform decomposition, real zeros, medians, angle wrap and valid counts.
- Six [worker client tests](../../tests/client.test.ts) passed for serialized dispatch, cancellation, late messages, cleanup, unsupported inputs, decode and startup failures and retry. Chrome ran both real tasks using the local runtime and model paths.

### 2026-12-12 · Development vision lab

- Passed `npm run lint`, `npm run typecheck`, `npm test` (24 tests), `npm run build` and local link/index checks. Node emitted non-fatal module detection warnings for the TypeScript tests.

- In Chrome on Windows, open the dev route and select the public MediaPipe [portrait](https://storage.googleapis.com/mediapipe-assets/portrait.jpg) and [pose](https://storage.googleapis.com/mediapipe-assets/pose.jpg) fixtures. Observed one face (478 points, 52 coefficients, 4 × 4 transform) and one 33-point pose on the portrait. The full-body fixture returned one pose and no face. Its six posture measurements remained available.
- Dropped a two-person composite and a dark blank frame, then added files past capacity. The five-photo set loaded each model once. Both detectors reached two subjects on the composite. Its measurements were excluded. Verified crop, missing pose, exposure, unsupported file, corrupt file, simulated model HTTP 503, retry and replacement during inference.
- Checked toggles, hover, tap, index selection, distance, angle and anchor highlights. Compared projected landmark coordinates with actual canvas pixels through zoom, drag, reset and resize. No horizontal page overflow at 320, 390, 768, 844 landscape, 1024, 1440 and 1920 CSS px. Emulated 390 × 844 touch at DPR 3 also passed five-file selection, zoom, tapping a selected point, raw output layout, switching and clearing.
- From selection through 64 seconds idle and clear, Chrome recorded seven same-origin GETs (worker, runtime pairs and two task files), no HTTP bodies or external requests. The local development WebSocket carried framework traffic. Its large initial message was the React DevTools log before selection. No image or landmark payloads observed. Clear left zero workers and revoked all eight created URLs across the replacement sequence.
- Next production build passed. Chrome against `next start` returned 200 for /, 404 for /vision-test including query and trailing-slash variants, with no vision assets requested. No live device or non-Chromium testing.

### Camera capture

Chrome with simulated video verified Flip, Cancel, Capture, denied permission fallback and ended tracks in the desktop lab and 390px onboarding. The lab launched its worker and onboarding displayed a gallery thumbnail. Physical camera switching remains unverified.

## Affected files

app/, lib/vision/, tests/, local model and runtime assets and the vault
