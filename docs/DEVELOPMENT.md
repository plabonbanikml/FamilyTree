# Local development

This repository uses Next.js App Router, JavaScript, Tailwind CSS, npm, next-intl, Better Auth, Prisma, and MySQL. See [README.md](../README.md) for the quick start and [AGENTS.md](../AGENTS.md) for contributor instructions.

## Setup

1. Copy `.env.example` to `.env` and set local database and Better Auth values. Keep `.env`, SQL dumps, session rows, and other private data out of commits.
2. Run `npm ci` and `npm run dev`. `predev` generates the Prisma client.
3. On Windows, `start-project.bat` can start XAMPP MySQL and the app; `import-xampp-database.bat` can import a separately held local dump. Read the script before running it against an existing database.

English routes are unprefixed; Bengali routes use `/bn`. Add UI text to both `messages/en.json` and `messages/bn.json` and use `@/i18n/navigation` for links. Detailed rules live in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Working on a feature

Keep routes and layouts in `src/app`, feature logic in its `src/features/` owner, generic UI in `src/components/ui`, and shared infrastructure in `src/lib`. Use fictional data only for previews and tests. Protect real data reads and writes with server-validated identity and resource authorization. Check the current API connection status in [BACKEND.md](BACKEND.md) before wiring a UI control.

Run relevant checks from [TESTING.md](TESTING.md) and record commands and actual results in the handoff. Update the current documentation for any changed API contract, schema, module boundary, setup step, or user-facing language rule. Keep historical test evidence in `docs/archive/` with its original date.
