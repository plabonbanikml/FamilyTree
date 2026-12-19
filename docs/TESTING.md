# Testing and migration

Check the affected behavior and both English and Bengali routes when code changes. Run `npm run lint` and `npm run build` before reporting an implemented feature complete, and report actual results or unavailable checks. A successful page load does not verify an entire workflow.

## Available commands

| Command | Purpose |
|---|---|
| `npm run lint` | ESLint |
| `npm run build` | Production build; runs Prisma generation first |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Create/apply a local schema migration |
| `npm run db:deploy` | Apply existing migrations |
| `npm run db:verify` | Existing database verification script |
| `npm run auth:verify` | Existing authentication flow verification script |

Browser verification scripts under `scripts/` cover design system, landing, localization, auth, and dashboard when their server/browser prerequisites are available. Inspect each script's prerequisites and output path before running it. There is no package-level `test` script.

## Change sequence

1. Inspect existing imports, routes, translations, providers, mocks, API contracts, and relevant scripts.
2. Record the current working tree and run checks relevant to the affected feature before a refactor.
3. Make a focused change; preserve English and Bengali navigation, data boundaries, and accessible states.
4. Run relevant checks again, plus lint/build for implemented features. Record what ran and what did not.
5. For schema changes, update `prisma/schema.prisma`, create a migration, regenerate the Prisma client and [DATABASE.md](DATABASE.md), and verify the data path without using private database dumps as fixtures.

The [archived baseline report](archive/architecture/BASELINE_REPORT.md) records an earlier frontend-only snapshot and does not certify current backend behavior. Other historical validation reports are listed in [archive/README.md](archive/README.md).
