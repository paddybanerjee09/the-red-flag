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

### 2026-12-12 · Placeholder end cards

- Lint, typecheck and the production build passed.
- Chrome played all eight cards at 1440 × 900 with motion and at 390 × 844 with reduced motion. Checked arrow keys, edge tap zones, Escape back to the profile, focus moving to Replay on the last card, second-person wording for Self, instant numbers under reduced motion and no horizontal overflow.
- The Next.js dev-tools badge covers the Previous control in development only.

### 2026-12-12 · Wrapped end screen

- Lint, typecheck and the production build passed.
- Chrome opened the end screen by Next, the right arrow, an edge tap and the card button at 1440 × 900 and 390 × 844, with no horizontal overflow. Focus moved to the results heading. Replay returned to card 1.
- Saved the Story, Portrait and Square PNGs with and without the name and photo, including a 21-character hyphenated name. The preview stayed inside its frame and every export fit its panel.
- Copy link put the site origin on the clipboard. Native share sheets were not exercised in headless Chrome.

### 2026-12-12 · Team card content and Premium

- Lint, typecheck and the production build passed.
- Chrome answered the new question 3 of 5 at 1440 and 390 CSS px, played all ten cards with motion and with reduced motion, and opened the end screen with no console errors or horizontal overflow.
- "Girls" produced a girl archetype, Self switched the lavender card to second person, and Unlock reported that Premium is coming soon.

## Affected files

app/ and the vault

### 2026-12-12 · Full-screen Wrapped with tap to reveal

- Lint, typecheck and the production build passed.
- Chrome played all ten cards at 1920×1080, 1440×900, 1180×820, 1024×640, 820×1180, 390×844, 320×568 and 844×390 with no console errors. Revealing worked by clicking the placeholder, tapping the card and pressing the right arrow; going back kept answers revealed and Replay hid them.
- Card content stayed between the progress bar and the controls at every size except the summary at 320×568 and 844×390, which scrolls from the top to reach its buttons.
