---
id: local-problem-form
date: 2026-12-25
status: superseded
superseded_by: ../../decisions/2026-12-29-reviewed-stories.md
decision_key: wrapped-local-problem-form
tags: [feature, privacy, reporting, testing]
---

# Local problem report preview

## Context

D205 replaces the public GitHub issue link on the photo screen. This is a local demonstration. It cannot deliver a complaint or alert anyone.

## Decision

- **D207.** Offer **Report a problem** only on the photo screen on loopback, including the Chrome harness. Remove the GitHub link on every host. Keep playback and the end screen unchanged.
- **D208.** Require one choice from Technical issue, Inappropriate result, Unauthorized photo use and Safety concern. Start with nothing selected. Allow an optional description up to 500 characters. Ask the user to leave out names, contact details and links. Accept no attachments or contact fields.
- **D209.** Open a separate native dialog. State that no one will receive the report. Test submission discards the draft and confirms that nothing was sent or saved. Closing or pressing Escape also discards it. The dialog takes no answers, photos, user identifiers or other application context.
- **D210.** Hide reporting while opening files or processing. Keep existing cancellation available. Preserve the current photo run, face selections and permission. Return focus to the trigger on dismissal.
- **D211.** Keep the reviewed portrait, short landscape and completion layouts. Use a single column on phones in portrait and two columns on wide, short screens.

## Consequences

The form has no network, storage, analytics or notification path. It cannot trigger the [sitewide stop](../../decisions/2026-12-25-mock-emergency-stop.md). The description guidance is advisory. A real recipient, handling procedure, retention policy and delivery mechanism remain undecided. The [initial release scope](../../decisions/2026-12-25-initial-screening-scope.md) remains unchanged.

## Affected files

[Photo step](../../../app/PhotoStep.tsx), [footer styles](../../../app/PhotoStep.module.css), `app/ProblemDialog.tsx` and `app/ProblemDialog.module.css` (retired), [Chrome tests](../../../tests/wrapped.browser.mjs) and [verification](../../runs/ACCEPTANCE.md).
