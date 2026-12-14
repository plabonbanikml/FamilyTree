# FamilyTree

CSE3422 Software Engineering Lab · Five-member team · Scrumban

FamilyTree is a JavaScript Next.js App Router application using Tailwind CSS, next-intl, Better Auth, Prisma, and MySQL. The repository uses a feature-oriented modular structure under src/features.

## Architecture and database

- System flow: [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md)
- Database ERD: [docs/architecture/DATABASE_ERD.md](docs/architecture/DATABASE_ERD.md)
- Prisma schema: [prisma/schema.prisma](prisma/schema.prisma)
- Prisma client and connection: [src/lib/prisma.js](src/lib/prisma.js)
- Database API routes: [src/app/api/](src/app/api/)
- Feature implementation: [src/features/](src/features/)

The localized pages in src/app compose feature UI. Feature requests go to API routes, which validate the Better Auth session and family-space access where required, then use Prisma to read or write MySQL. The public Emergency Bridge token route is intentionally separate from authenticated routes.

## Main features

Dashboard, Family Tree, Events, Social Feed, Friends, Messages, Emergency Feed, Emergency Bridge, Family Care, My Profile, Settings, and Notifications.

Development seed scripts and src/mocks contain test or preview content. Use fictional details for development. Do not treat preview data as production data or authorization.

## Run locally

Copy .env.example to .env and configure the local MySQL connection and Better Auth settings without committing secrets. Then run npm ci and npm run dev.

On Windows, double-click start-project.bat to start XAMPP MySQL, set DATABASE_URL to the local familytree_dev database, import the private familytree_dev.sql dump when the target database is empty, verify all Prisma model tables and migration records, install npm packages if needed, apply pending migrations, open VS Code, launch Prisma Studio, start the app, and open the browser. It preserves the other local .env settings and does not seed demo families. Keep familytree_dev.sql beside the project root. This requires Node.js, XAMPP's default root account without a password on port 3306, and internet access for the first npm install. VS Code opens only if installed; the app and database setup continue without it.

To import or verify the database without starting the app, double-click import-xampp-database.bat. It will not overwrite a populated database; it verifies a populated target and skips re-import when the required tables and migrations are present. Keep SQL dumps private because they contain account and family data.

The lower-level scripts/setup-and-run.mjs still seeds the Rahman–Hasan and Chowdhury demo families. Avoid running it against an imported database when you want to preserve all existing records.

English routes are unprefixed; Bengali routes use /bn. The application uses routes under src/app/[locale]/.

## Authentication and current limits

Password signup and login use Better Auth. Email OTP is temporarily disabled; password recovery/reset is unavailable until an email recovery flow is configured. The Emergency Bridge stores cards and scan logs, but SMS and phone-call delivery are not configured.

Digital legacy and other unfinished previews should be treated as development-only. Restrict the temporary /design-system route before public production deployment.

## Validation

- npm run lint
- npm run build

Read [docs/architecture/OVERVIEW.md](docs/architecture/OVERVIEW.md), [docs/LOCALIZATION.md](docs/LOCALIZATION.md), and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) before changing architecture, translations, or UI.
