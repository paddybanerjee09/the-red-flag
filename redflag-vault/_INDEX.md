---
id: index
date: 2026-12-25
status: active
tags: [routing, memory]
---

# Project index

## Context

Read this after applicable agent instructions.

## Decision

Read [CURRENT_TASK.md](CURRENT_TASK.md) next. Use this catalog to select the smallest relevant set of notes. Archive is excluded from routine retrieval.

## Consequences

Maintain this table with every active note addition, rename, or retirement.

| Document | Description | Status | Tags |
| --- | --- | --- | --- |
| [../AGENTS.md](../AGENTS.md) | Repository agent instructions | active | workflow agents |
| [../README.md](../README.md) | Local setup and scaffold handoff | active | setup |
| [../SPEC.md](../SPEC.md) | Product requirements and acceptance criteria | active | product requirements |
| [_INDEX.md](_INDEX.md) | Sole catalog for selective retrieval | active | memory routing |
| [architecture/SYSTEM.md](architecture/SYSTEM.md) | Browser and server responsibilities | active | architecture nextjs privacy |
| [product/OVERVIEW.md](product/OVERVIEW.md) | Product intent and current scope | active | product onboarding |
| [features/presets-and-player/CONTEXT.md](features/presets-and-player/CONTEXT.md) | Fictional presets and signal inspection | active | feature presets player |
| [features/wrapped/CONTEXT.md](features/wrapped/CONTEXT.md) | Wrapped playback and accessibility | active | feature playback |
| [features/wrapped/HANDOFF.md](features/wrapped/HANDOFF.md) | Nine cards, end screen and export handoff | active | feature wrapped handoff |
| [features/wrapped/PERFORMANCE.md](features/wrapped/PERFORMANCE.md) | Playback timing, causes of dropped frames and reproduction steps | active | feature wrapped performance testing |
| [features/photo-analysis/CONTEXT.md](features/photo-analysis/CONTEXT.md) | Adult declaration, review and per-photo recovery | active | feature uploads privacy |
| [features/report-generation/CONTEXT.md](features/report-generation/CONTEXT.md) | Simulated photo analysis and report validation | active | feature reports validation |
| [workflows/GIT_WORKFLOW.md](workflows/GIT_WORKFLOW.md) | Branch, commit, review, and merge workflow | active | git review workflow |
| [workflows/LOCAL_SETUP.md](workflows/LOCAL_SETUP.md) | Local environment and checks | active | workflow setup verification |
| [workflows/MEMORY_PROTOCOL.md](workflows/MEMORY_PROTOCOL.md) | Selective retrieval and task lifecycle | active | workflow memory decisions |
| [templates/NOTE.md](templates/NOTE.md) | Template for durable notes | active | template notes decisions |
| [templates/TASK.md](templates/TASK.md) | Template for the single task record | active | template task workflow |
| [CURRENT_TASK.md](CURRENT_TASK.md) | Single task record, idle between features | active | task workflow |
| [runs/ACCEPTANCE.md](runs/ACCEPTANCE.md) | Observed check results and blockers | active | checks evidence |
| [design/UI_GUIDE.md](design/UI_GUIDE.md) | Canonical interface and interaction guide | active | design ui accessibility copy |
| [decisions/2026-12-24-adult-photo-eligibility.md](decisions/2026-12-24-adult-photo-eligibility.md) | Adult eligibility and local photo previews | accepted | architecture privacy reports |
| [decisions/2026-12-24-photo-selection.md](decisions/2026-12-24-photo-selection.md) | Face selection, optional pose and per-photo recovery with test doubles | accepted | feature uploads privacy testing |
| [decisions/2026-12-24-contextual-wrapped.md](decisions/2026-12-24-contextual-wrapped.md) | Contextual scores, generated lines and the Alibi Credibility reveal | accepted | feature reports playback testing |
| [decisions/2026-12-24-wrapped-photo-references.md](decisions/2026-12-24-wrapped-photo-references.md) | Checked photo references and paused local viewer | accepted | feature playback reports testing |
| [decisions/2026-12-24-custom-roles.md](decisions/2026-12-24-custom-roles.md) | Contextual role writing, checked sources and local partner selection | accepted | feature reports playback privacy testing |
| [decisions/2026-12-24-candidate-scenes.md](decisions/2026-12-24-candidate-scenes.md) | Version 2 replies, venues, clocks and candidate-specific sources | accepted | feature reports playback privacy testing |
| [decisions/2026-12-25-luna-writing-prompt.md](decisions/2026-12-25-luna-writing-prompt.md) | Luna’s writing brief for the private launcher and offline rehearsal | accepted | feature reports writing testing |
| [decisions/2026-12-25-photo-context.md](decisions/2026-12-25-photo-context.md) | Checked tight crops, spatial relationships and repeated arrangements | accepted | feature reports privacy testing |
| [decisions/2026-12-25-luna-batch.md](decisions/2026-12-25-luna-batch.md) | Single mock request, exact quiz, custom objects and candidate count | accepted | feature reports privacy testing |
| [decisions/2026-12-25-mock-disclosure.md](decisions/2026-12-25-mock-disclosure.md) | Mock permission, processing details and share warning | accepted | feature privacy sharing testing |
| [decisions/2026-12-25-mock-admission.md](decisions/2026-12-25-mock-admission.md) | Mock bot verification, one-use upload grants, shared quotas and spend reservations | accepted | architecture reports controls testing |
| [decisions/2026-12-25-local-mediapipe.md](decisions/2026-12-25-local-mediapipe.md) | Local MediaPipe review, selection, worker lifetime and supported cues | accepted | architecture mediapipe privacy testing |
| [decisions/2026-12-25-face-recheck-evaluation.md](decisions/2026-12-25-face-recheck-evaluation.md) | Isolated Python and Chrome face comparison, quality and timing | accepted | testing mediapipe privacy architecture |
| [decisions/2026-12-25-face-startup-comparison.md](decisions/2026-12-25-face-startup-comparison.md) | Timed isolated face startup comparison and zero-byte checks | accepted | testing mediapipe privacy performance |
| [decisions/2026-12-25-initial-screening-scope.md](decisions/2026-12-25-initial-screening-scope.md) | Initial photo safeguards and test-only screening | accepted | architecture privacy safety |
| [decisions/2026-12-25-mock-emergency-stop.md](decisions/2026-12-25-mock-emergency-stop.md) | Sitewide cancellation, renewed permission and late usage settlement in tests | accepted | architecture reports controls testing |
| [decisions/2026-12-25-local-problem-form.md](decisions/2026-12-25-local-problem-form.md) | Local photo-screen problem report preview and draft privacy | accepted | feature privacy reporting testing |
| [decisions/2026-12-25-offline-luna-adapter.md](decisions/2026-12-25-offline-luna-adapter.md) | Offline OpenAI SDK, bounded replies and simulated token charges | accepted | architecture reports controls testing |
| [decisions/2026-12-25-offline-writing-evaluation.md](decisions/2026-12-25-offline-writing-evaluation.md) | Nine synthetic reports, independent evidence checks and duplicate writing | accepted | feature reports writing testing |
| [decisions/2026-12-25-offline-rehearsal.md](decisions/2026-12-25-offline-rehearsal.md) | Four-case offline review, evidence checks and private HTML output | accepted | feature reports testing privacy |
| [decisions/2026-12-25-luna-workshop.md](decisions/2026-12-25-luna-workshop.md) | D250–D259 implementation choices for review, isolated writing and standalone playback | accepted | feature reports testing review |
| [decisions/2026-12-25-personal-luna.md](decisions/2026-12-25-personal-luna.md) | D260–D269 original private launcher, local review and transfer boundaries | accepted | privacy local reports costs |
| [decisions/2026-12-25-repeat-luna.md](decisions/2026-12-25-repeat-luna.md) | D270, D273 and D290 repeatable loopback reports and durable spending limits | accepted | privacy local reports costs |
| [decisions/2026-12-25-photo-preparation.md](decisions/2026-12-25-photo-preparation.md) | Large camera originals, adaptive PNG compression and upload recovery | accepted | photos local privacy validation |
| [decisions/2026-12-26-consumer-stills.md](decisions/2026-12-26-consumer-stills.md) | Consumer image formats, manual corrections and compact private Luna output | accepted | photos local reports validation |
| [decisions/2026-12-25-face-suggestions.md](decisions/2026-12-25-face-suggestions.md) | D270–D280 local face suggestions, manual selection and limits of the first demo change | accepted | photos privacy local reports |
| [decisions/2026-12-25-person-check.md](decisions/2026-12-25-person-check.md) | D284–D289 local face or person evidence before counting, recovery and group selection | accepted | photos local privacy validation |
| [wrap_category.md](wrap_category.md) | Wrapped category ideas | draft | product wrapped |
| [interactive_wrapped_ppl.md](interactive_wrapped_ppl.md) | Proposed Wrapped interactions | draft | product wrapped |
| [wrapped_instuctions.md](wrapped_instuctions.md) | Proposed ten-card Wrapped sequence | draft | product wrapped |

## Affected files

Root handoff documents and vault Markdown.
