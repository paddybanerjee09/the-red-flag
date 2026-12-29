# Agent instructions

- After applicable agent instructions, read [the index](redflag-vault/_INDEX.md) first and then [the task record](redflag-vault/CURRENT_TASK.md) at the start or resumption of work. Use the index to select the smallest relevant set of feature, architecture, workflow, and decision notes.
- Before changing UI, styling, interface copy, layout, or interactions, read the canonical [UI guide](redflag-vault/design/UI_GUIDE.md). Point any editor-specific rules there.
- Keep all public copy, API-generated wording, Wrapped slides and exports completely deadpan. Present the pseudoscience in a serious research voice. The shared landing footer and spouse disclaimer in `app/disclaimer.ts` are the only exceptions. Never explain the joke elsewhere. Follow [SPEC.md](SPEC.md) for current copy and data boundaries.
- Verify the repository, current main, Git identity, and remote access before source-control writes. Branch from current main for each feature or independently reviewable iteration. Keep feature commits off main.
- Stage explicit paths or hunks, inspect the staged diff, and run appropriate checks. Commit small, cohesive slices with their affected memory and verification evidence. Keep unrelated cleanup out.
- Open a draft PR after the first coherent commit when remote access and authorization are available. Maintain its scope, checks, and open issues. Merge only after explicit approval of that PR from the user or designated owner and after required checks pass. Material changes require renewed approval.
- Preserve hooks and protections. Configure required PR review for main where authorized or recommend it otherwise. Report verified protections, local state, remote state, and specific blockers.
- Follow the [memory protocol](redflag-vault/workflows/MEMORY_PROTOCOL.md). Keep durable facts and decisions in the vault. Keep credentials, personal photos, and raw model outputs out of repository memory.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
