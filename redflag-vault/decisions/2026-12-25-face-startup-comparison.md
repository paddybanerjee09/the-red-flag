---
id: face-startup-comparison
date: 2026-12-25
status: accepted
decision_key: wrapped-face-startup-comparison
tags: [testing, mediapipe, privacy, performance]
---

# Comparing two start times for the face check

## Context

The [first isolated evaluation](2026-12-25-face-recheck-evaluation.md) timed out once. D187–D191 authorize an isolated comparison of starting a fresh process before or after the last simulated general safety check. This decision covers the experiment only.

## Decision

- **D188.** Simulate all preceding checks as complete. The sequential case waits for the last check before starting Python. The early case launches Python immediately before the last check and loads the same model before reading stdin. Neither sends a batch header or image bytes until the final verdict is explicitly true. No process or model instance is reused between batches.
- **D189.** Use one approved public example and a batch of five copies. Prepare the full oriented PNGs once outside the timer. Compare 0, 2 and 6 seconds of simulated final screening. Keep checks for blocked, cancelled and stalled screening separate from the 36 timed batches. Inspect the process pipe and require zero bytes on those failure paths.
- **D190.** Both batch sizes must save at least one second in the two-second case. Subtract the early median from the sequential median before rounding. Require consistent selections and cues, no additional timeouts in each condition and no other errors. Each successful result must uniquely match the original browser target and pass the same face-quality rules. Compare the ordered framing, light and expression cues. Server pose remains deferred.
- **D191.** Run three adjacent pairs for each size and wait, alternating the leading method each pair. Time from the start of the final step through the checked result. The ten-second face deadline starts at process launch. For early startup that includes any time still waiting for clearance. The timer never resets when the image bytes are released. An unsuccessful trial leaves the corresponding median and difference unavailable. Never retry or drop a trial to improve a median.

## Consequences

Use the [optional local test](../workflows/LOCAL_SETUP.md#timed-startup-comparison). The [measurements](../runs/ACCEPTANCE.md) are for this desktop with synthetic delays, a populated environment and a single public subject. They do not measure a real screening service, concurrent submissions, mobile latency or production resource limits. Loading early can use resources even when the last check fails. The app remains disconnected, the default comparison remains sequential and there is no live provider call.

## Affected files

[Browser entry](../../tests/mediapipe.browser.mjs), [trial driver](../../tests/startup-comparison.mjs), [statistics](../../tests/startup-stats.mjs), [adapter](../../tests/face-recheck.mjs), [Python worker](../../lib/photo/face_recheck.py), their tests and local verification notes.
