---
id: system
date: 2026-12-29
status: active
tags: [architecture, nextjs, privacy]
---

# Browser and server responsibilities

## Context

The Next.js client holds answers, the uploader’s declaration, selected files and any completed story in memory. See [adult photo eligibility](../decisions/2026-12-24-adult-photo-eligibility.md).

## Decision

In the ordinary Next.js app, the subject must be 18–125 and the uploader must separately confirm being 18 or older before the photo screen mounts. Only then does `GET /api/photo` establish a 30-minute HttpOnly, SameSite=Strict session. It reports `vision: false`. The picker and camera support previews. When the browser is on loopback, a successful disabled response permits [on-device review](../decisions/2026-12-25-local-mediapipe.md) after permission. This path ends on the photo screen without sending answers or files. It cannot request server eligibility, upload grants or reports. The route reads no provider credentials and rejects all POSTs.

The [Python face comparison](../decisions/2026-12-25-face-recheck-evaluation.md) belongs to the test suite. Node passes normalized public and synthetic fixtures to a local process after Chrome closes. Both the Next route and the private demo run without Python.

The [private launcher](../decisions/2026-12-29-private-limits.md) serves the built page and local assets on IPv4 loopback. A separate availability field allows the review to request explicit authorization. The private preflight confirms that the server key is still available and bound to this process. The simulated challenge remains confined to the offline route. The same admission checks bind the declared age, ordered file hashes, selections and answers before upload. The [picker](../decisions/2026-12-26-consumer-stills.md) prepares large files and additional still formats on the device before review. The service decodes each approved still, normalizes orientation, strips metadata, applies adaptive PNG filtering, checks size and framing, then reserves US$0.10 before the SDK count. A [local SQLite ledger](../../lib/photo/personal-budget.ts) serializes the spending checks across restarts and concurrent processes. Reconcile each verified charge once and retain unresolved holds. Follow [D277](../decisions/2026-12-25-face-suggestions.md) to send manual points and group centres in percentages. Keep face rectangles on the local machine. The browser checks each photo and requires a valid suggestion or deliberate manual point for every retained frame before private review, upload, token count and generation. Person boxes stay in the browser. The private server verifies files, manifest and bounds but cannot verify the detector decision independently. It has no content moderation service. No test verdicts or fixture responses are installed in the launcher. The server validates the [version 3 draft](../decisions/2026-12-29-reviewed-stories.md), requests a separate text review, applies authorized edits and validates the result. Both the server and client check evidence mappings and writing.

The [private evaluator](../../evaluation/run.mjs) has no HTTP endpoint. It prepares an explicitly authorized batch in a network-isolated browser, verifies the project allocation and plan ID, then calls the same reviewed batch handler with the same SQLite ledger. Only this process knows the labels. Private local player files contain personal data. Keep them outside Git, the web root and shared storage.

The following submission contract runs only with test doubles.

1. After explicit permission, submit the exact subject age and uploader confirmation to `POST /api/photo` with `X-Photo-Request: eligibility`. Check whole years and `uploaderAdult: true`. Return a one-use approval bound to the session and age for 30 minutes.
2. Run the [simulated face and person checks](../features/photo-analysis/CONTEXT.md) on new photos. Require a suggested region or a supported manual point on each. Changing files or targets invalidates admission. Ignore stale responses.
3. **Continue** sends the ordered manifest and a fresh simulated challenge to [preflight](../decisions/2026-12-25-mock-admission.md) with a one-use age approval. Check the signed session, trusted network and hourly, daily and spend limits. The five-minute grant permits one exact upload. Send one [bounded batch](../decisions/2026-12-25-luna-batch.md) using `X-Photo-Request: wrapped`, `X-Photo-Consent: permission,luna,quiz` and `X-Photo-Approval`. Consume the matching approval before reading. Require the exact quiz and ordered manifest, unique IDs, valid selections, lengths and matching byte digests. The digest checks pairing within one upload. It cannot establish trust in the client.
4. Test specialist screening on all originals, then on the full normalized PNGs. Only after all pass, simulate general screening on those PNGs. The older region comparison tests also check matching face counts and a unique 0.50 intersection over union match. Verify the cleared bytes again before the [mock writer and editor](../features/report-generation/CONTEXT.md).
5. Recheck availability and claim the report start and full cost reservation in a single simulated transaction immediately before dispatch. Send only the exact questionnaire, image framing and brightness, applicable selection points, numbered full frames, writing instructions, schema and eligible catalog for the writer, then the validated text draft and audience context for the editor to the test transport. Keep cookies, uploader status, approvals, IDs, digests, regions, face counts, raw landmarks and failure reasons out. Both service and browser check the combined observations and report against the original order. The browser resolves the selected scene and sources.
6. Expiry preserves reviews and selections. Require fresh permission and an explicit action to refresh the session and eligibility. Every new submission needs a new approval.
7. The [sitewide stop](../decisions/2026-12-25-mock-emergency-stop.md) cancels pending work, revokes unspent approvals and grants, and withholds unfinished results across all workers sharing the store. A rapid restart cannot release those results. Preserve quotas and reconcile any charge once.


[D250–D259](../decisions/2026-12-25-luna-workshop.md) isolate Codex authoring, standalone playback, fake count requests, disconnected Turnstile adapters and a real Python face comparison. None provides a live website transport. The loopback server skips recompressing the shared WASM file and revalidates it on load.

## Consequences

Service tests pass the same [in-memory store](../../lib/photo/admission.ts) to multiple worker instances. A lost response keeps its cost reservation. The store models transactional admission locally. Real PostgreSQL, Turnstile, deployment limits and paid usage remain outside this build.

Only Node tests inject the [offline Luna adapter](../decisions/2026-12-25-offline-luna-adapter.md). The SDK serializes each request into an in-memory responder. The service checks bounded JSON, the response model and final usage before validating the report. The application route has no SDK client or generation transport.

Keep responses uncached. Abort stale work on cancellation or exit. Open [Wrapped](../features/wrapped/CONTEXT.md) only after every stage succeeds. Playback, replay and PNG generation use the completed local story. Starting over clears answers, files and results.

## Affected files

`app/api/photo/`, `lib/photo/`, `lib/vision/`, `app/PhotoStep.tsx`, `app/questionnaire.tsx` and `app/story.ts`
