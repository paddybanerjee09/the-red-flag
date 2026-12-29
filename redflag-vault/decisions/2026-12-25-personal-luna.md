---
id: personal-luna
date: 2026-12-29
status: accepted
decision_key: wrapped-private-personal-run
tags: [privacy, local, reports, costs]
---

# Private localhost transfer boundary

[D270, D273 and D290](2026-12-25-repeat-luna.md) replace the original code and one-attempt controls. The [current private limits](2026-12-29-private-limits.md) apply throughout. Keep the private process, owner-initiated transfers, review and file constraints.

## Context

The owner extended the [offline workshop](2026-12-25-luna-workshop.md) to personal photos. D260–D262 cover one private attempt. The ordinary site, offline evaluation and public release retain their own boundaries.

## Decision

| ID | Choice | Effect |
| --- | --- | --- |
| D260 | Owner alone initiates the application API run. | Picking photos, checking them locally, and opening the review cannot send anything to OpenAI. Only **Generate** starts submission. |
| D261 | Keep the full adult subject and relationship flow. | Accept one to five permitted stills, including groups. Keep the uploader declaration, subject age 18–125 and everyone’s permission. Never infer age or identity from detection. |
| D262 | Grant credits only. | Require explicit transfer permission and confirmed coverage for both passes, standard rates, no competing use and no paid fallback. Stop if uncertain. |

Implementation decisions made for owner review follow.

| ID | Choice | Effect |
| --- | --- | --- |
| D263 | Serve the built page from a separate IPv4 loopback process. | Exact socket, Host and same-origin checks, no proxy headers, no general filesystem serving. The ordinary Next photo route has no transport. |
| D264 | No owner code. | A fresh session-bound upload grant covers the exact ordered manifest. Keep the 30-minute session and five-minute grant. |
| D265 | Claim a report slot and funds atomically before contacting the provider. | The persistent ledger prevents an unverified charge being released on restart. Correctable local image failures before dispatch consume no allowance. |
| D266 | Verify stills and [selection](2026-12-25-face-suggestions.md). | Check signatures, size, still decoding, metadata removal, full PNG integrity and framing. Enforce 20,000,000 bytes per normalized image and the combined budget in D269. Share a position only for group or manual selections. |
| D267 | Use corresponding provider inputs for each count and generation. | The writer receives the reviewed full frames and answers. The editor receives text only. Use strict schemas and no tools, storage, redirects or retries. |
| D268 | Require verified responses under the [current ceilings](2026-12-29-private-limits.md). | Verify standard service, model, usage and complete results. Withhold the entire story on a failed pass. |
| D269 | Owner raised each reviewed input to 12 MiB and the combined normalized PNG limit to 60 MiB. | These replace the size budgets in D144 and D266. The 1–5 file count, pixel limits, per-PNG ceiling and spending guard remain. Both byte limits are inclusive. |

## Consequences

Grant settings, availability, taxes, rates and provider retention cannot be established from a key. This launcher has no access to a billing control plane. The owner must independently confirm the grant-only conditions before use. Do not proceed when uncertain. The local gate limits attempts and estimated usage. It cannot change provider billing.

File and face checks do not moderate content. The synthetic verdicts in the [screening tests](2026-12-25-initial-screening-scope.md) remain test-only. There is no independent content screening, hosted incident operation or external reporting integration in the personal process. Keep public access, tunnels, deployment and paid fallback off. Only the separately authorized [fixed evaluation](2026-12-29-private-limits.md) can initiate a batch outside the launcher.

## Affected files

[Setup](../workflows/LOCAL_SETUP.md), [review](../../app/PersonalReview.tsx), [launcher](../../personal-server.mjs), [private service](../../lib/photo/personal.ts), [transport](../../lib/photo/personal-luna.ts), [detector](../../lib/photo/personal-vision.mjs), [loopback test](../../tests/personal-loopback.mjs) and [checks](../runs/ACCEPTANCE.md).
