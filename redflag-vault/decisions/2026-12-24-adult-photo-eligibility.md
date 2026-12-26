---
id: adult-photo-eligibility
date: 2026-12-25
status: accepted
decision_key: browser-server-boundary
tags: [architecture, privacy, reports]
---

# Adult eligibility and local photo previews

## Context

D28 covers the questionnaire and eligibility checks. It replaces [the previous report boundary](../archive/decisions/2026-12-12-wrapped-report.md). Provider integration and public uploads remain separate work.

## Decision

- **D23–D26, D28** — Accept whole years from 18 through 125 for the subject. Remove the birthday question, sign reveal and derived fields. Before mounting the first photo screen, require a separate adult declaration from the uploader, including for self-submissions. Keep it in memory once per run. Back and Escape preserve answers. An underage answer clears the run. Reset and refresh require a new declaration.
- **D11, D29** — In the simulated flow, obtain photo permission before submitting only the subject’s age in years and the uploader’s adult declaration to The Red Flag. Validate both before analysis. [D135](2026-12-25-luna-batch.md) changes the age handling. Require the same exact age at eligibility and at the single approved upload, and include it in the mock questionnaire.
- **D30** — Back cancels an invalid draft. Saving a different age requires new permission and a fresh report. Compare the draft with the saved age in memory. A change discards the story and preserves the selection for resubmission. Saving the former age again cannot reopen the discarded story.
- **D32** — Allow local camera and file previews. Disable uploads and generation in the app, even with provider credentials present. Exercise the remaining flow with synthetic inputs and test doubles only.
- **D33, D35** — Show “Checking age eligibility…” and wait up to 10 seconds. Offer Choose photos or Back on failure with no automatic retry. Each mock approval expires after 30 minutes. D134 uses a fresh approval for each batch. Submission consumes it. Another unused approval may remain valid until expiry. Review immediate revocation before live use.
- **D34, D36, D37** — State the adult rule and local preview limit in About. Describe taking or selecting one to five photos for browser previews in How it works. [D148–D152](2026-12-25-mock-disclosure.md) add a visible explanation and expandable details above the same checkbox in the simulated flow.
- **D38** — Keep the reviewed portrait, landscape and underage dialog layouts. Focus the heading initially. Do not select an age response by default.

## Consequences

Self-declarations cannot establish actual age or another person’s permission. The test contract does not authorize public uploads. Keep live processing off pending a separate review. Export defaults and the one-person flow are unchanged.

## Affected files

[System boundary](../architecture/SYSTEM.md), [photo analysis](../features/photo-analysis/CONTEXT.md), [report generation](../features/report-generation/CONTEXT.md) and [playback](../features/wrapped/CONTEXT.md)
