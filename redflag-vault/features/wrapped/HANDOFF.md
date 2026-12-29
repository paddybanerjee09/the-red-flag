---
id: wrapped-handoff
date: 2026-12-29
status: active
tags: [feature, wrapped, handoff]
---

# Wrapped integration handoff

## Context

[Playback](CONTEXT.md) starts only after validation. Treat a changed age, gender, attraction, relationship or photo selection as a new submission. Cancelled edits preserve the accepted story. Return focus to View Wrapped after closing.

## Decision

| File | Responsibility |
| --- | --- |
| [reply.ts](../../../lib/photo/reply.ts) | Verify the report, observations, references, questionnaire, branch and exact shape. |
| [story.ts](../../../app/story.ts) | Select the requested partner or preferred pool. Remove the unused candidate. Resolve only supported name and possessive tokens in one pass. |
| [results.ts](../../../app/results.ts) | Supply each branch’s actual sequence, questions, values, transcript copy, sources and share projection. |
| [wrapped.tsx](../../../app/wrapped.tsx) | Track explicit reveals, pause, guesses, clues, inspected slices and replay. |
| [StoryCharts.tsx](../../../app/StoryCharts.tsx) | Keep the bar endpoints, interactive percentages and animated market point tied to report data. |
| [PhotoViewer.tsx](../../../app/PhotoViewer.tsx) | Bind one-based citations to the same reviewed file order and open a paused full-frame viewer. |
| [endscreen.tsx](../../../app/endscreen.tsx) | Present the transcript, profile, controls and local share dialog. |
| [sharecard.ts](../../../app/sharecard.ts) | Draw Story, Portrait and Square PNGs using the projected copy and only an explicitly selected cited file. |

## Consequences

Run `npm run test:browser` against a loopback production build. For isolated playback use `node tests/wrapped.browser.mjs --player`. Set `VIEWPORT=390x844` for both normal-speed paths or `MOTION=reduce` for the reduced-motion matrix. Set `SHOTS_DIR` outside the checkout to inspect synthetic frames and PNG previews.

The harness submits local illustrations using a worker double, intercepts the API and validates the manifest. It sends horizontal touch gestures through Chrome while preserving native vertical scrolling and pinch zoom. It checks the text painted on each export against its accessible preview, measures clipping and footer overlap, samples the selected illustration and compares the preview bytes with the download and native share payload. It does not measure provider quality. See [performance](PERFORMANCE.md) and the [acceptance log](../../runs/ACCEPTANCE.md).

## Affected files

[Browser setup](../../../tests/wrapped-setup.mjs), [journey tests](../../../tests/wrapped.browser.mjs), [unit tests](../../../tests/story.test.ts)
