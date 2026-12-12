---
id: setup
date: 2026-12-12
status: active
tags: [workflow, setup, verification]
---

# Local environment and checks

## Context

Development runs locally with Node.js and npm.

## Decision

Use the commands in [README.md](../../README.md). The scaffold needs no environment configuration. Future server secrets belong in ignored .env.local.

## Consequences

Record commands, outcomes and blockers in [acceptance evidence](../runs/ACCEPTANCE.md).

### Opening the vault in Obsidian

Open `redflag-vault/` as the vault, not the repository root. Git tracks only the shared settings in `.obsidian/`: app.json, core-plugins.json and templates.json. Workspace layout, caches, community plugins and `.trash/` stay local.

- New links use relative Markdown paths, which match the existing notes. Obsidian updates them when you rename a file.
- `archive/` is excluded from search and the graph, which matches the memory protocol.
- **Templates: Insert template** draws from `templates/` and fills `{{date}}` as YYYY-MM-DD.
- Links that point outside the vault, such as `../AGENTS.md`, appear unresolved in Obsidian. They still work on GitHub and for agents.
- Keep personal photos out of the vault. Don't add attachments.

## Affected files

README.md, package.json and .env.example
