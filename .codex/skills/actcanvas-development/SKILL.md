---
name: actcanvas-development
description: Use when Codex works on the ActCanvas repository: planning or implementing product changes, updating architecture or data-model documentation, touching local-first persistence, AI generation flows, story canvas behavior, game-content support, migrations, tests, or any feature that changes workspace data.
---

# ActCanvas Development

## Overview

Use this skill to keep ActCanvas changes aligned with the repository's local-first architecture,
workspace document model, command-layer boundary, and documentation workflow.

## Required Startup

Before planning or editing, read:

- `AGENTS.md`
- `docs/README.md`
- `docs/ai-workflow.md`
- The task-relevant docs listed in `docs/README.md`

For game-content work, also read `docs/game-content-expansion-plan.md`.

## Operating Rules

- Preserve the single-user, local-first product boundary: no account, cloud sync, collaboration, or server state unless a later ADR changes the product.
- Treat `WorkspaceDocument` as the atomic saved business document. Large binary assets must not be embedded in workspace JSON.
- Put durable business rules in `src/domain` or `src/application/commands`, then call them from UI code.
- Keep `app.js` as a compatibility UI adapter during the gradual migration; do not add new complex domain rules there.
- Run domain validation after commands, migrations, imports, and saves that alter workspace data.
- Update documentation when changing schema, persistence, export formats, AI behavior, or user-visible workflows.

## Standard Loop

1. Build context from docs and code.
2. State the feature's affected entities, schema impact, migration path, failure modes, and tests.
3. Implement in the smallest coherent slice.
4. Validate with the narrowest reliable command set, expanding to `npm run check` for shared behavior or release-level work.
5. Sync docs and mention any skipped verification.

## Reference Map

- Architecture: `docs/architecture.md`
- Data model and invariants: `docs/data-model.md`
- Storage, migration, recovery, backup: `docs/storage-and-recovery.md`
- Test expectations: `docs/testing.md`
- Historical optimization plan: `docs/architecture-optimization-plan.md`
- Game-content roadmap: `docs/game-content-expansion-plan.md`
