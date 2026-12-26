---
id: luna-workshop
date: 2026-12-25
status: accepted
decision_key: wrapped-agent-evaluation
tags: [reports, testing, controls, review]
---

# Decisions to review after D249

## Context

The owner delegated routine implementation decisions and requested GPT-6 Luna subagents for writing instead of direct model API calls. The [earlier rehearsal](2026-12-25-offline-rehearsal.md) remains a separate regression suite. The numbered implementation decisions below are recorded for owner review. They do not grant permission for an account lookup, live app integration, real user data transfer, paid fallback, publication or a merge.

## Decision

| ID | Choice | Reason and consequence |
| --- | --- | --- |
| D250 | Use isolated `gpt-6-luna` writers in Codex on the four synthetic cases. | No inherited chat or answers. Give each writer the approved instructions, schema, synthetic questionnaire, ordered staging cues and exact normalized PNGs. Start with the close-up. Review before the remaining three. The app never invokes Codex. |
| D251 | Give the writer an offline draft checker. | Standalone chat output has no API-enforced schema. Withhold bad submissions. A writer can check length, labels and shape while composing a separate draft. Never repair a submitted response, reroll automatically or relax a rule for playback. |
| D252 | Keep the four reports in a fresh standalone player outside Git. | Bundle the real ten-card player and local fonts in memory. No photo picker, account, script host, result URL or network dependency. Enable local PNG downloads, replay and photo citations. Return to the example list in place of editing the fixed profile. A separate explicit command builds the handwritten regression set. Missing agent results fail closed. |
| D253 | Check synthetic evidence independently. | Require the packet images, schema, instructions and context to match the current request. Compare watch observations and citations against the correct drawing, without requiring the writer to mention it. Omission is inconclusive. A recognizable detail or funny line still needs human judgment. |
| D254 | Strengthen validation in both parsers. | Reject unsupported numbered photo references, catalog descriptions recycled as custom writing, repeated titles or lines, subject-name echoes and additional Unicode contact or pronoun variants. Exact-name matching can reject ordinary words. Single-character names and disguised personal details remain limitations. |
| D255 | Keep cost accounting a simulation. | No live token count. Exercise four injected 120,000-token input bounds, 8,192 output tokens, 4 KiB count envelopes, 30-second count deadlines, request fingerprints and grant-only review gates. Retain the two-cent reservation and eight-cent ceiling in the simulation. No credits or actual token usage were measured. |
| D256 | Keep Turnstile disconnected. | Use a 10-second widget script deadline and up to 120 seconds for the user. New widget per attempt, no hidden field, refresh or retries. Enforce the five-second verifier deadline, 8 KiB response ceiling, exact configured hostname, fresh timestamp and action. Use injected fake transports for checks. |
| D257 | Test the full face recheck in isolation. | Only after all screening checks pass, run one Python process per batch with a shared ten-second deadline. Bind each row to the PNG checksum and dimensions. Verify face count, overlap, width and features. Recompute framing and brightness. Require expression agreement and omit unverified pose. The local review still shows supported posture. |
| D258 | Prevent runtime recompression on loopback. | Limit the no-transform header to the MediaPipe WASM binary and loopback Host headers. Retain revalidation, other hosts' normal compression and all detection deadlines. |
| D259 | Leave every external switch off. | No public uploads, account changes, paid services, deployment or repository publication. Keep the daily bandwidth number open. The provider-backed site, hosting, data handling and incident operations need separate verification. |

## Consequences

[Continue to D260–D268](2026-12-25-personal-luna.md) for the separate owner-only launcher. The offline workshop remains isolated.

The agent exercises real writing and image interpretation within Codex. One isolated writer per set can produce different scores and phrasing. The moved-watch regression still keeps its text fixed. A different outcome between the two evaluation methods is expected. Neither establishes app API availability, provider acceptance, latency, billing or retention.

Roll back local review by closing its tab. The standalone file keeps working independently of the site. The public route remains unconfigured. Do not put the test responder, packet folder, example reports or subagent workflow behind a public route. Keep packet folders, HTML, screenshots, unredacted output and private research out of Git.

## Affected files

[Local workflow](../workflows/LOCAL_SETUP.md), [verification](../runs/ACCEPTANCE.md), [packets](../../tests/run-luna-packets.ts), [draft checks](../../tests/luna-draft.ts), [player](../../tests/run-luna-player.mjs), [count simulation](../../tests/luna-counts.ts), [server checks](../../lib/photo/service.ts) and [Turnstile](../../lib/photo/turnstile.ts).
