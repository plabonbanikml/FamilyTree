# FamilyTree Architecture Overview

## Project status

FamilyTree is a JavaScript Next.js App Router application using React, Tailwind CSS, next-intl, Better Auth, Prisma, and MySQL. It is organized as a modular monolith: one Next.js application with feature-owned UI and data operations.

The system diagram is in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md). The database relationship diagrams are in [DATABASE_ERD.md](DATABASE_ERD.md). Both describe current repository code; the ERD can be regenerated from Prisma schema with node scripts/generate-erd-doc.mjs.

## Request and data flow

1. Localized routes and page composition live under src/app/[locale]/. Some modules use the shared src/app/[locale]/(application)/[module]/page.js dispatcher.
2. Feature screens live under src/features/. Shared layout and UI live under src/components/.
3. Feature components call endpoints under src/app/api/.
4. Protected API handlers use src/lib/protectedApi.js to resolve the Better Auth user session. Handlers that operate on family data use src/lib/activeSpaces.js and check the user's active family-space membership.
5. Feature server operations or route handlers use the Prisma client from src/lib/prisma.js to read/write MySQL.
6. Prisma models, indexes, enums, and relationships are declared in prisma/schema.prisma; migration history is under prisma/migrations/.

Authentication uses the Better Auth Prisma adapter configured in src/features/auth/server/auth.js. Password signup and login are enabled. Email OTP and password recovery/reset are temporarily disabled.

The Emergency Bridge public-token endpoint is separate from authenticated API routes. It reads public-safe card data and persists scan logs. SMS and phone-call providers are not configured.

## Repository responsibilities

| Path | Responsibility |
|---|---|
| src/app/ | Localized routes, layouts, metadata, and API route handlers |
| src/features/ | Feature UI, context, domain rules, validation, and feature-owned server operations |
| src/components/layout/ | Application shell and navigation |
| src/components/shared/ | Domain-independent shared UI and providers |
| src/components/ui/ | Reusable domain-independent UI primitives |
| src/lib/ | Prisma client and shared API/access helpers |
| src/config/ | Navigation and application configuration |
| src/i18n/ and messages/ | Locale-aware routing and English/Bengali UI text |
| src/mocks/ | Fictional development and preview examples; not authentication or production authorization |
| prisma/ | MySQL schema and migrations |
| scripts/ | Local setup, seed, and verification utilities |
| docs/ | Architecture, design, localization, and feature documentation |

## Feature ownership and current scope

| Capability | Main folder | Current implementation |
|---|---|---|
| Dashboard / Home | src/features/dashboard/ | Aggregates family space, events, emergency, care, and social data |
| Interactive Family Tree | src/features/family-tree/ | People, claims, relationship proposals, tree reads, and review flows |
| Family Management | src/features/family-management/ | Family spaces, invitations, membership review, and access |
| Event Management | src/features/events/ | Event create/read/update and related guest/planning data |
| Family Social & Communication | src/features/social-feed/, src/features/friends/, src/features/messaging/ | Posts, friend requests, direct/group messaging |
| Emergency Feed | src/features/emergency/ | Family incident posts and coordination; separate from Emergency Bridge |
| Emergency Bridge | src/features/emergency-bridge/ | Card, public token view, and persisted responder scan log; outbound SMS/calls are not configured |
| Family Care | src/features/family-care/ | Care tasks, access grants, and prescriptions |
| Profile, Settings, Notifications | Corresponding src/features/ folders | Account/profile, preferences, and notification flows |
| Digital legacy and memorial previews | src/features/death-vault/, src/features/beneficiary-access/, src/features/memorial/ | Development previews; do not treat them as a secure legacy release system |

## Data and preview boundaries

The Prisma/MySQL API path is used for the protected flows listed above. Some UI contexts, seeded examples, and remaining planned-module previews still use fictional development state. A successful preview interaction does not by itself mean a database write occurred.

Keep credentials and private data in server-side operations. Client components must not import server-only code or receive database credentials. The public Emergency Bridge route returns only fields allowed by its visibility settings.

## Verification evidence

Two temporary accounts were used against the local development MySQL database to verify membership, sibling relationship, mutual friend, posts, messages, events, emergency feed, Emergency Bridge scan log, care task, and profile flows. The test rows were removed afterwards. Authenticated browser smoke checks loaded the corresponding feature routes without page runtime errors.

The system is a local development setup, not a production deployment. External email recovery and Emergency Bridge SMS/phone dispatch are not configured.
