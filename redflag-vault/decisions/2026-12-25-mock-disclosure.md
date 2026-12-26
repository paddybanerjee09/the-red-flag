---
id: mock-disclosure
date: 2026-12-25
status: accepted
decision_key: mock-disclosure
tags: [feature, privacy, sharing, testing]
---

# Photo permission and sharing notices

## Context

D147 reviewed the [single request](2026-12-25-luna-batch.md) and the distinction between permission to process a submission and the separate decision to share a card. The standard app still supports local previews only. Only the Chrome harness simulates the upload and report.

## Decision

| Decision | Behavior in the mock |
| --- | --- |
| D148, D152 | State “No photos are sent to OpenAI.” Keep the purpose, who sees the result, OpenAI, exact age and attraction visible. Use conditional wording for what processing would involve. |
| D148 | Use “What happens to my information?” for expandable details above the checkbox. Explain the adult checks, visible expression and posture, full photos including other people, all questionnaire fields and where the selection coordinates stay. |
| D149 | Keep the D11 permission checkbox verbatim. The explanation now accompanies it, updating D37. Opening or closing the details does not grant permission or send a request. |
| D150 | Defer changes to the research proposal and DSM-5 passage. The mock does not substantiate the homepage claims. |
| D151 | Show “Check the name and photo preview before sharing. Recipients can keep copies.” beside the name and photo options, separate from status messages. Use the same warning in the player and end screen. Keep it out of saved and shared images. |
| D153 | Keep the reviewed short notice, expanded panel with space for keyboard focus and warning above the share actions. |

## Consequences

The no-transfer statement describes the test harness only. It would be inaccurate if the request went to OpenAI. A live version would need to describe the actual full-photo transfer before submission.

Keep **Show name** on and **Show photo** off by default. An optional photo in a PNG uses a square crop of the first image. The simulated model request uses full frames. The preview warning does not authorize sharing.

Clearing or changing selections still resets permission. Editing substantive answers still requires a new submission. Real processing, retention, deletion, withdrawal, screening recipients and the homepage claims require separate review before release. This mock makes no retention promise.

## Affected files

[Photo step](../../app/PhotoStep.tsx), [share composer](../../app/endscreen.tsx), [UI guide](../design/UI_GUIDE.md), [browser checks](../../tests/wrapped.browser.mjs) and [specification](../../SPEC.md).
