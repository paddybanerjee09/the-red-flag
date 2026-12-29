---
id: mock-disclosure
date: 2026-12-29
status: accepted
decision_key: mock-disclosure
tags: [feature, privacy, sharing, testing]
---

# Photo permission and sharing notices

## Context

D147 reviewed the [ordered batch](2026-12-25-luna-batch.md) and the distinction between permission to process a submission and the separate decision to share a card. The standard app supports local previews and on-device review on loopback. The Chrome harness simulates the upload and report.

## Decision

| Decision | Behavior |
| --- | --- |
| D148, D152 | State “No photos are sent to OpenAI.” Keep the purpose, who sees the result, OpenAI, exact age and attraction visible. Use conditional wording for what processing would involve. |
| D148 | Expand the simulation details to describe the adult checks, full images including background people, all questionnaire fields and position percentages for groups or manual selections. |
| D149 | Keep “I have permission to use these photos” separate from the details toggle. Opening or closing the details neither grants permission nor sends a request. |
| D150 | Use the [approved homepage copy](../../SPEC.md#voice-and-homepage). The mock does not substantiate the homepage claims. |
| D151 | Show “Check the name and photo preview before sharing. Recipients can keep copies.” beside the name and photo options, separate from status messages. Use the same warning in the player and end screen. Keep it out of saved and shared images. |
| D153 | Keep the reviewed short notice, expanded panel with space for keyboard focus and warning above the share actions. |

## Consequences

For the [private launcher](2026-12-29-private-limits.md), state “OpenAI receives these images for analysis” when the user chooses Generate. Review answers and full photos before submission. Separate transfer permission from the operator’s grant confirmation. Local previews and local checks make no provider transfer.

Keep **Show name** on and **Show photo** off by default. Where available, an optional photo uses the cited image. The simulated model request uses full frames. The preview warning does not authorize sharing.

Clearing or changing selections still resets permission. Editing substantive answers still requires a new submission. Retention, deletion, withdrawal, screening recipients and the homepage claims require separate review before public release. This mock makes no retention promise.

## Affected files

[Photo step](../../app/PhotoStep.tsx), [share composer](../../app/endscreen.tsx), [UI guide](../design/UI_GUIDE.md), [browser checks](../../tests/wrapped.browser.mjs) and [specification](../../SPEC.md).
