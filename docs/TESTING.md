# Testing and migration

Check the affected behavior and both English and Bengali routes when code changes. Run `npm run lint` and `npm run build` before reporting an implemented feature complete, and report actual results or unavailable checks. A successful page load does not verify an entire workflow.

## Available commands

| Command | Purpose |
|---|---|
| `npm run lint` | ESLint |
| `npm run test:unit` | Database-free feature and refactor regression tests |
| `npm run test:integration` | Auth/family/care/events/messaging API and database flow; requires `AUTH_VERIFY_DATABASE_URL` pointing to a disposable database distinct from `DATABASE_URL` |
| `npm run test:media-integration` | Media cleanup reference and retry flow against a disposable database and temporary files; requires the same isolated test database |
| `npm run media:cleanup` | Retry pending private file deletions against `DATABASE_URL`; run on the host that stores `storage/` |
| `npx tsc --noEmit` | Incremental TypeScript check (`tsconfig.json`) |
| `npm run build` | Production build; runs Prisma generation first |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Create/apply a local schema migration |
| `npm run db:deploy` | Apply existing migrations |
| `npm run db:verify` | Existing database verification script (requires MySQL on `127.0.0.1:3306`) |
| `npm run auth:verify` | Existing authentication flow verification script |
| `node scripts/verify-family-tree-layout.cjs` | Family Tree layout & connector checks |
| `node scripts/verify-family-tree-logic.cjs` | Family Tree kinship, GEDCOM round-trip, and en/bn translation parity checks |
| `node scripts/verify-family-tree-security.cjs` | Family Tree validation, GEDCOM cycle/edge, and access checks |
| `node scripts/verify-family-workspace-storage.cjs` | Local workspace storage and session-space isolation checks |

Browser verification scripts under `scripts/` cover design system, landing, localization, auth, and dashboard when their server/browser prerequisites are available. Inspect each script's prerequisites and output path before running it. There is no package-level `test` script.

`test:integration` and `auth:verify` write and clean up fictional accounts, spaces, and messages. Provision a separate disposable database, deploy the current migrations there, and set `AUTH_VERIFY_DATABASE_URL` to that database before running either command. The verifier refuses the application's `DATABASE_URL`. If `AUTH_VERIFY_BASE_URL` points to an already running server, also set `AUTH_VERIFY_SERVER_DATABASE_URL` to the same test URL so the verifier cannot target a server with unknown database settings. Do not point these commands at the developer or production database.

`test:integration` uses the API-only mode of `verify-auth-flow.cjs`. `auth:verify` also runs browser UI checks; its Family Tree selectors still need updating to the current interface. The API-only result does not certify browser behavior or the Death Vault/Memorial user flows.

Private Vault and Memorial file deletions leave pending markers in `storage/media-cleanup-queue/` before the database reference is removed. Running application servers retry them every ten minutes; `npm run media:cleanup` retries them immediately. Keep the queue and media directories on the same persistent host volume. The retry checks current database references and keeps a pending marker if a file is still referenced or cannot be deleted. If the app is offline, schedule `npm run media:cleanup` on that host after the database is reachable.

## Change sequence

1. Inspect existing imports, routes, translations, providers, mocks, API contracts, and relevant scripts.
2. Record the current working tree and run checks relevant to the affected feature before a refactor.
3. Make a focused change; preserve English and Bengali navigation, data boundaries, and accessible states.
4. Run relevant checks again, plus lint/build for implemented features. Record what ran and what did not.
5. For schema changes, update `prisma/schema.prisma`, create a migration, regenerate the Prisma client and [DATABASE.md](DATABASE.md), and verify the data path without using private database dumps as fixtures.

The [archived baseline report](archive/architecture/BASELINE_REPORT.md) records an earlier frontend-only snapshot and does not certify current backend behavior. Other historical validation reports are listed in [archive/README.md](archive/README.md).
