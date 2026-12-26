---
id: personal-luna
date: 2026-12-25
status: accepted
decision_key: wrapped-private-personal-run
tags: [privacy, local, reports, costs]
---

# Original private localhost report

[D270, D273 and D290](2026-12-25-repeat-luna.md) replace the original code and one-attempt controls below. Keep the private process, owner-initiated transfers, review and file constraints.

## Context

The owner extended the [offline workshop](2026-12-25-luna-workshop.md) to personal photos. D260–D262 cover one private attempt. The ordinary site, offline evaluation and public release retain their own boundaries.

## Decision

| ID | Choice | Effect |
| --- | --- | --- |
| D260 | Owner alone initiates the application API run. | Picking photos, checking them locally, opening the review and entering a code cannot send anything to OpenAI. Only **Generate** starts submission. |
| D261 | Keep the full adult subject and relationship flow. | Accept one to five permitted stills, including groups. Keep the uploader declaration, subject age 18–125 and everyone’s permission. Never infer age or identity from detection. |
| D262 | Allow at most one count and one report within US$0.02 of grant credits. | Require explicit permission for both transfers and owner confirmation of available grant, standard rates, no competing use and no paid fallback. Stop if uncertain. No automated live checks. |

Implementation decisions made for owner review follow.

| ID | Choice | Effect |
| --- | --- | --- |
| D263 | Serve the built page from a separate IPv4 loopback process. | Exact socket, Host and same-origin checks, no proxy headers, no general filesystem serving. The ordinary Next photo route has no transport. |
| D264 | Require an eight-digit owner code from a private file outside Git. | Five wrong codes lock the process. A fresh session-bound upload grant covers the exact ordered manifest. Keep the 30-minute session, five-minute grant and request quotas. |
| D265 | Consume the allowance by exclusive file creation before contacting the provider. | A restart, lost response, invalid count or interrupted operation cannot repeat the transfer. The empty claim contains no inputs or report. Correctable image failures before that point keep the allowance. |
| D266 | Original browser checks and isolated Python face recheck. [D274](2026-12-25-face-suggestions.md) supersedes these detector and cue rules in the demo. | Verify file signatures, size, still decoding, metadata removal, full PNG integrity, detection count, selected overlap and quality. Enforce 20,000,000 bytes per normalized image and the combined budget in D269. Recompute framing and lighting. Include an expression only on agreement. Keep coordinates and posture on device. |
| D267 | Use identical provider inputs for counting and generation. | Full normalized images and exact answers go to OpenAI once to count, then once for a qualifying generation. Use the same prompt and strict schema, no tools, store disabled, no redirects or retries and one shared 30-second provider deadline. |
| D268 | Keep the conservative cost ceiling and reject unverified responses. | Cap input at 120,000 tokens and output at 8,192. At the configured short-context rates the worst estimate is 19,096 microdollars. Require standard service, matching model, consistent usage, complete response and valid evidence. Preserve the existing Wrapped, replay and export paths. |
| D269 | Owner raised each original to 12 MiB and the combined normalized PNG limit to 60 MiB. | These replace the size budgets in D144 and D266. The 1–5 file count, pixel limits, per-PNG ceiling and spending guard remain. Both byte limits are inclusive. |

## Consequences

Grant settings, availability, taxes, rates and provider retention cannot be established from a key. This launcher has no access to a billing control plane. The owner must independently confirm the grant-only conditions before use. Do not proceed when uncertain. The local gate limits attempts and estimated usage. It cannot change provider billing.

File and face checks do not moderate content. The synthetic verdicts in the [screening tests](2026-12-25-initial-screening-scope.md) remain test-only. There is no independent content screening, hosted incident operation or external reporting integration in the personal process. Keep public access, tunnels, deployment, additional spending, repeat attempts and agent-initiated transfers off.

## Affected files

[Setup](../workflows/LOCAL_SETUP.md), [review](../../app/PersonalReview.tsx), [launcher](../../personal-server.mjs), [one-run gate](../../lib/photo/personal.ts), [transport](../../lib/photo/personal-luna.ts), [detector](../../lib/photo/personal-vision.mjs), [loopback test](../../tests/personal-loopback.mjs) and [checks](../runs/ACCEPTANCE.md).
