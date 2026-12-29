---
id: mock-admission
date: 2026-12-29
status: accepted
decision_key: wrapped-mock-admission
tags: [architecture, reports, privacy, testing]
---

# Admission and budget controls in the local mock

## Context

D154–D171 cover synthetic checks only. [The application route](../../app/api/photo/route.ts) passes no configuration to the service. It reports vision disabled and refuses every POST. The browser harness intercepts the route on loopback. Service tests inject a separate fake verifier, trusted address, detectors, cost information and mock transport. No live testing, credentials, paid resources or provider settings are authorized.

## Decision

- D154–D157. Model up to US$30 per verified credit cycle and US$10 per UTC day. Limit this mock to six report starts per minute. No additional paid services. Actual credits, shared usage, prices, reset dates and capacity remain unverified.
- D158–D161. Plan anonymous access with signed 30-minute sessions. Target a Canadian Node.js server and transactional PostgreSQL in the same region if included in available capacity. The host and proxy are undecided. Verify the entire proxy path before enabling uploads.
- D162. The mock checks expiry on access. Keep challenge fingerprints for ten minutes, allowance counters for their rolling windows up to 24 hours, opaque run and cost records for 48 hours and daily totals for 35 UTC days. Outstanding charges survive individual record deletion in the balance until its own reset. Keep the active credit balance independent of daily rows. No names, quiz answers, photos, raw addresses, challenge tokens or model text in these records.
- D163–D165. Each session can have one active job. Limit the whole site to two active jobs without queuing. Charge photo bytes received on failed uploads. The daily bandwidth cap is **open pending hosting selection**. Preserve the [batch limits](2026-12-25-luna-batch.md).

| Scope | Eligibility and preflight | Report starts | Incoming original photos |
| --- | --- | --- | --- |
| Session | 10 per 10 minutes | 3 per 30 minutes | 120 MiB per 30 minutes |
| Network | 60 per 10 minutes | 10 per hour and 12 per rolling 24 hours | 480 MiB per hour |
| Site | Both local limits apply | 6 per minute | 240 MiB per minute |

- D166. Check the budget before issuing a grant. Atomically reserve 100,000 microdollars at dispatch. Require a verified test allocation and an injected input bound up to 120,000 tokens per pass. Model two generations with up to 32,768 output tokens each, including reasoning. Each costs at most 31,384 microdollars in this simulation. The mock has no provider count requests. The [private ledger](2026-12-29-private-limits.md) also reserves for counts. Deny an unknown bound or missing credit. Freeze further starts on an over-bound charge.
- A dispatched generation uses a report start even if the response fails validation. Settle verified cost once against the dispatch day and cycle. Keep uncertain amounts reserved, reconcile for 24 hours, then count the full reservation. Never issue a second request on cancellation or timeout. Do not automatically renew the credit allocation.
- D167 and D171. Show a local message above the retained selections. Give the actual delay for temporary limits and the local reset time for a daily stop. Distinguish busy, unavailable and uncertain responses. Never render remote diagnostics. Retrying requires a deliberate action, fresh credentials and a new run. Keep [photo recovery](2026-12-24-photo-selection.md) for a rejected file.
- D168. On Continue, send the exact ordered manifest, run ID and a fresh test challenge with the approval and consent version. Claim the run and token together before awaiting verification. Require success, exact test hostname, action `wrapped_generate` and a fresh timestamp. Allow five seconds for verification. Issue one grant for that session and manifest for five minutes at most, bounded by the age approval. Consume the grant before reading the upload. Verify the manifest and file digests before checks.
- D169–D170. Key network counters by a temporary keyed identifier for a trusted IPv4 address or IPv6 /64. Ignore user-supplied forwarding headers. Deny unverified addresses. Expire abandoned job leases after 90 seconds. A transport still pending after disconnect keeps its slot until completion or expiry. Expiring a slot never refunds money.

## Consequences

The shared object models serial transactions between service instances **within a test process**. Tests inject the [sitewide emergency stop](2026-12-25-mock-emergency-stop.md) and store outages separately. Restarting the entire process loses this state. A deployment needs a durable store, verified clocks and grants, scheduled cleanup, ingress and outbound traffic limits, service eligibility, provider retention review and a real token ceiling. No real challenge, persistent database, proxy, region or spend limit has been configured.

## Affected files

[Admission](../../lib/photo/admission.ts), [quotas](../../lib/photo/quotas.ts), [budget](../../lib/photo/budget.ts), [service](../../lib/photo/service.ts), [client](../../app/photoRequests.ts), [review screen](../../app/PhotoStep.tsx) and [verification](../runs/ACCEPTANCE.md).
