---
id: offline-luna-adapter
date: 2026-12-29
status: accepted
decision_key: wrapped-offline-luna-adapter
tags: [architecture, reports, controls, testing]
---

# Offline Luna Responses adapter

## Context

D206 exercises the [ordered batch](2026-12-25-luna-batch.md) through the official SDK using synthetic inputs. Only isolated tests provide the adapter to the mock service. The [application route](../../app/api/photo/route.ts) still constructs an unconfigured service. Live allowance remains US$0.

## Decision

- **D212–D214.** Pin `openai@7.82.1` and its lock entry. Use the Responses API with a placeholder key, an invalid test origin, a mandatory in-memory responder, SDK logging off, zero retries and the shared simulation deadline. The responder sees only the method, path, serialized body and abort signal. Use `detail: "auto"` for each ordered, full-frame PNG. Retain the strict schema, xhigh reasoning effort, up to 32,768 output tokens per pass, no tools and `store: false`.
- **D215–D217.** Request `gpt-6-luna`. Accept that exact response model or a snapshot with a valid `-YYYY-MM-DD` suffix. Require a final status, safe integer input and output counts and an exact total. Check cached and reasoning counts when included. Model US$0.125 per million input tokens and US$0.50 per million output tokens. Round each pass up to a whole microdollar and sum the verified costs. Count reasoning within output once.
- **D218.** Bound the entire JSON envelope to 1 MiB before parsing. Check the declared length when supplied and count bytes as they arrive. Discard HTTP error bodies. Never forward SDK diagnostics, raw observations or usage as a substitute for a validated report.

## Consequences

Collect verified usage for each dispatched pass before checking the response. Settle the total once. A refusal, truncation or invalid report with confirmed usage consumes the modeled amount and returns the unavailable state. A missing or untrusted charge leaves the [report reservation](2026-12-25-mock-admission.md) in place and returns the uncertain state. D219 confirms that a reported count beyond the reserved input or output bound freezes starts and retains the hold. Missing usage alone keeps the hold without freezing starts. Never retry automatically. A [stop](2026-12-25-mock-emergency-stop.md) withholds unfinished reports even if buffered usage arrives later.

The input ceiling and credit cycle are injected test values. Passing offline checks cannot establish account access, live schema acceptance, image sizing, actual token use, price, latency or writing quality. No credential setup, user uploads or service activation is part of this decision.

## Affected files

[Adapter](../../lib/photo/luna-adapter.ts), [request](../../lib/photo/report.ts), [bounded reads](../../lib/photo/bounded.ts), [service](../../lib/photo/service.ts), [budget](../../lib/photo/budget.ts), [package](../../package.json), [lockfile](../../package-lock.json), [request tests](../../tests/luna-request.test.ts), [response tests](../../tests/luna-adapter.test.ts), [cancellation tests](../../tests/luna-cancellation.test.ts) and [acceptance evidence](../runs/ACCEPTANCE.md).
