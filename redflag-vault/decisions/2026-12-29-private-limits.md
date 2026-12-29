---
id: reviewed-private-limits
date: 2026-12-29
status: accepted
decision_key: reviewed-private-limits
tags: [privacy, local, reports, costs, evaluation]
---

# Private two-pass reports and grant accounting

## Context

Apply these limits to the loopback launcher and the fixed evaluation command. Keep the ordinary Next route closed. Preserve the review and one-use submission protections of the [private launcher](2026-12-25-repeat-luna.md). Its earlier cost, timing and single-call figures are historical.

## Decision

One report comprises a writer count and generation, then a text-only editor count and generation. The writer receives the reviewed frames. The editor receives the validated draft, questionnaire and numbered observations. Both use the same Responses model, `gpt-6-luna`, with `xhigh`, up to 65,536 generated tokens each after counting, no tools, storage off and retries off. Only a validated edited result leaves the server. Use the default service tier. Require bounded JSON, verified model, usage and service tier before settlement.

Verified against the installed OpenAI SDK 7.82.1 and published documentation on 2026-12-29.

- [Model capabilities](https://developers.openai.com/api/docs/models/gpt-6-luna) include xhigh effort, image input, structured outputs and 128,000 maximum output tokens.
- [Counting tokens](https://developers.openai.com/api/docs/guides/token-counting) covers the complete processed input. Send the same images or text, instructions, schema, tools and reasoning settings for each count as for its corresponding generation. Only generations receive the output cap. [Reasoning tokens](https://developers.openai.com/api/docs/guides/reasoning) count toward output, along with visible and formatting tokens.
- [Standard short-context pricing](https://developers.openai.com/api/docs/pricing) lists US$0.10 per million uncached inputs, US$0.125 per million default cache writes, US$0.01 per million cached inputs and US$0.50 per million outputs. Use the cache-write rate for every input. Require ordinary Standard pricing without regional surcharges or extended retention. Recheck rates, tier, count charges and eligibility before a live run.
- Cap each input at 120,000 tokens, safely inside the short context band. Count responses do not give a billing receipt. Allow another full input charge per count. The conservative bound per pass is 15,000 + 15,000 + 20,000 = 50,000 microUSD. Two passes can use the entire 100,000 microUSD hold. The default request and uncounted simulation use 40,000 output tokens. This is the maximum at the full input allowance.
- With a verified count of `n` input tokens the private adapter reserves twice `ceil(n / 8)` microUSD for counting and input. Each remaining microUSD covers two output tokens. Limit the generation to the smaller of 65,536 and `2 × (50000 − 2 × ceil(n / 8))`. Keep the shared request fields fixed. The actual allowance is pinned to the verified count even if billed input is lower. Each generation has its own count, limit and reservation. Record the sent limit with numeric usage. Never borrow from the other pass or assume a cache discount. Charge rounded-up estimates for verified usage including the count allowance. These are local bounds, independent of the billing statement.

Use one 1,500-second provider deadline across both passes. The job lease allows 1,575 seconds, the HTTP bridge 1,580 seconds and the browser 1,585 seconds. A request returned without verifiable usage after about five minutes. The precise cause was unavailable. A private [HTTP dispatcher](../../lib/photo/luna-http.ts) now aligns response headers and body timing with the shared deadline because [Undici's default header timeout](https://github.com/nodejs/undici/blob/v7.28.0/docs/docs/api/Client.md) is 300 seconds. Keep the signal, 1 MiB response cap and no redirects. Leave the default dispatcher for unrelated requests. A cancellation, refusal, invalid answer or failed count ends that attempt. Never continue with an unedited report.

### Operator setup

Use the existing private state parent and project credentials described in [local setup](../workflows/LOCAL_SETUP.md). Check actual unexpired funding, current provider rate limits, model access and the absence of competing charges, paid fallback, auto-recharge and regional premiums in the authorized account. Do not purchase credits or change the account. Without verified coverage, use offline commands only.

The server checks a process-local operator declaration. It cannot discover a grant balance from a project key. Stop other local jobs before taking a balance snapshot. The allocation must stay exclusive across all participating launchers. Use an absolute limit consisting of the existing local cycle debit, including holds, plus the additional verified grant allocation in microUSD. Use the same ceiling for every launcher. Never re-add a prior allocation to a newer ledger balance.

Run from the repository root to inspect the local ledger and calculate the project fingerprint without printing credentials.

```powershell
$project = node --experimental-strip-types --input-type=module -e '
  import { personalState, projectKey } from "./lib/photo/personal.ts"
  import { createHash } from "node:crypto"
  const key = projectKey(".env.local", process.env.OPENAI_API_KEY ?? process.env.openai_api_key)
  if (!key) throw Error("Project unavailable")
  const state = personalState("C:/RedFlagReviews")
  console.log(JSON.stringify({
    ...state.inspect(), keyHash: createHash("sha256").update(key).digest("hex")
  }))
  state.close()
' | ConvertFrom-Json
$project.cycleMicros
$project.stopped
```

Only after checking the live conditions above, set the following values in the same private shell. For a launcher-only session leave the job ID blank. For evaluation enter the exact frozen plan ID. Choose an expiry within the verified grant period. The server checks for at least one full job deadline of coverage.

```powershell
$grant = @{
  keyHash = $project.keyHash
  grantOnly = $true
  cycleCeilingMicros = [long](Read-Host 'Verified absolute cycle ceiling in microUSD')
  expires = [DateTimeOffset]::Parse((Read-Host 'Coverage expiry in ISO 8601 with UTC offset')).ToUnixTimeMilliseconds()
  jobId = Read-Host 'Frozen evaluation ID or blank for launcher'
}
$env:REDFLAG_VERIFIED_GRANT_JSON = $grant | ConvertTo-Json -Compress
```

Keep this declaration out of Git, the UI, test outputs and shared logs. Clear it from the shell when done. For the launcher, review every transfer and confirm permission and coverage again before Generate. Only the separate evaluation command can use a job allocation.

## Consequences

- SQLite claims one report slot and US$0.10 before the first provider transfer. Each stage has an independent, one-time settlement. Release the unused editor share when no editor ran. Keep unresolved shares reserved. Stop new starts on overrun. Preserve prior balances, daily history, unresolved rows and the stop flag in place. The legacy one-shot marker retains its original two-cent debit.
- A failed dispatched attempt counts. Local validation failures and offline checks never use live slots. Limit the shared private network to 50 attempts per rolling hour, a session to 25 per rolling 30 minutes, and all private processes to 100 per rolling 24 hours. Private preflight and upload limits accommodate complete batches of five 12 MiB files. The existing public test counters stay separate.
- Limit spend to US$10 per UTC day and US$30 per grant cycle, further restricted by verified funding. Settle against the original UTC day. Keep the cycle debit across restarts and key changes. There is no automatic renewal.
- One evaluation job has 100 attempts across revisions and one concurrent report. Its pseudonymous attempt total survives ordinary request pruning. All evaluator processes share the concurrency limit. A restart after interrupted dispatch retains the charge and waits for the lease to expire. No private images, outputs, answers, credentials or filenames enter the ledger.

## Affected files

[Limits](../../lib/photo/budget.ts), [SQLite](../../lib/photo/personal-budget.ts), [admission](../../lib/photo/admission.ts), [private service](../../lib/photo/personal.ts), [transport](../../lib/photo/personal-luna.ts), [shared processing](../../lib/photo/service.ts), [count rehearsal](../../tests/luna-counts.ts), [service tests](../../tests/personal-service.test.ts).
