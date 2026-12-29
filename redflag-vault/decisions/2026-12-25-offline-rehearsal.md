---
id: offline-rehearsal
date: 2026-12-29
status: accepted
decision_key: wrapped-offline-rehearsal
tags: [feature, reports, testing, privacy]
---

# Offline rehearsal and writing review

## Context

The [comparison](2026-12-25-offline-writing-evaluation.md) covers nine handwritten reports. D236 implements its four-case rehearsal in a separate test command. The app still constructs the disabled photo service.

## Decision

- **D236–D237.** Run the close-up with the passport story (94), gym seat reservation (12), bedroom book and phone (53), then the same gym story with the watch moved from Photo 3 to Photo 4. Only the watch and its references change. Keep these numbers, text, expected details and review notes out of the writer request.
- **D238.** Write one self-contained HTML page on demand, with selectable cases, the exact screened PNGs, request summaries and a separate evidence checklist. Keep choices in the tab across case changes. Reload clears all choices. Clear choices resets the active case only.
- **D239.** Stop at the first failed automatic check. Return a nonzero exit code and show only completed cases, the failed stage and cases never attempted. Keep failed replies and diagnostic text off the page. A missing watch mention without a conflicting claim makes the comparison inconclusive.
- **D240.** Use a fresh directory in the approved private location outside Git. Refuse Git directories and linked worktrees after resolving directory links. Never overwrite an earlier review. Keep local machine paths, screenshots and HTML out of repository memory.

- **D241.** Keep the reviewed desktop and phone layout with numbered photo controls, request summary, evidence and six manual writing checks per case.
- **D242–D245.** Keep the [controls](../../tests/luna-examples.ts) separate from production prompts. The high fixtures use 94/16/89 and 53/54/46. The two gym cases use the same low story. Generate a fresh private page and leave the earlier review intact.
- **D246–D249.** Simulate [current grant-only controls](2026-12-29-private-limits.md) for both passes. No live count or transfer. Stop on an error without automatic retries.

[D250](2026-12-25-luna-workshop.md) describes the separate synthetic writing workshop.

## Consequences

The shared [mock harness](../../tests/luna-harness.ts) exercises the [offline SDK adapter](2026-12-25-offline-luna-adapter.md), service and browser report parser. The [runner](../../tests/luna-rehearsal.ts) checks the known watch dial in the synthetic frames and validates the numbered sources. These checks cannot recognize arbitrary objects or evaluate live model quality.

A human reviewer checks the conclusion against its evidence, clarity and coherence across six results. Require two of those three checks plus audience and photo fit, humor and safe supported claims. Automatic checks do not constitute a writing review. This work grants no live access or spending.

## Affected files

[Local commands](../workflows/LOCAL_SETUP.md), [page](../../tests/luna-review.ts), [controls](../../tests/luna-review.js), [styles](../../tests/luna-review.css), [writer](../../tests/luna-output.ts), [rehearsal tests](../../tests/luna-rehearsal.test.ts), [browser checks](../../tests/luna-review.browser.mjs) and [acceptance evidence](../runs/ACCEPTANCE.md).
