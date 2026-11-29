# FamilyTree Architecture Overview

## Project stage

FamilyTree is a frontend-first Next.js App Router project for a five-person university team. The current application uses JavaScript, Tailwind CSS, `next-intl`, fictional mock data, and reusable React components. MySQL and Prisma are planned, but the repository has no database integration, server API/data layer, real authentication, or production authorization. This is an intentional project-stage boundary, not an implemented backend.

## Current architecture

The repository uses a feature-oriented structure under `src/features/`, route and layout composition under `src/app/`, shared UI under `src/components/`, locale configuration under `src/i18n/`, fictional data under `src/mocks/`, and English/Bengali message catalogs under `messages/`.

Next.js route pages generally import feature components. Some application routes are dedicated pages; other routes are dispatched by `src/app/[locale]/(application)/[module]/page.js`. The application route group is guarded to return not found outside development. This is a development-preview restriction, not real authentication or authorization.

Interactive feature pages and state providers are Client Components where browser interaction is needed. Locale layouts, route metadata, and route composition use Server Components. Existing feature contexts provide in-memory demo state. No persistence should be inferred from a successful UI action.

## Approved target direction

- Keep Next.js App Router and `src/features/`.
- Evolve toward a modular monolith: one application/deployment with clear feature ownership and controlled dependencies.
- Use internal layers only where a feature benefits from them. Do not require every feature to have controllers, services, repositories, adapters, or identical subfolders.
- Keep shared infrastructure small and cross-cutting. Feature-specific policies and workflows remain with the owning feature.
- Establish regression checks before moving files or changing route composition.
- Add backend, database, authentication, and authorization only in a separately assigned phase.

## Current frontend folder responsibilities

| Path | Responsibility | Status |
|---|---|---|
| `src/app/` | Next.js routes, layouts, metadata, global CSS, route composition | Implemented |
| `src/features/` | Feature and supporting-capability UI, state, and local logic | Implemented; retain |
| `src/components/layout/` | Public, auth, and application shell/navigation components | Implemented |
| `src/components/shared/` | Domain-neutral shared UI and providers | Implemented |
| `src/components/ui/` | Reusable UI primitives | Implemented |
| `src/config/` | Application navigation configuration | Implemented |
| `src/i18n/` | Locale routing, request configuration, navigation helpers | Implemented |
| `src/lib/` | Cross-cutting helpers; currently small | Implemented |
| `src/mocks/` | Fictional preview data consumed by frontend features | Implemented; development/test only |
| `messages/` | English (`en`) and Bengali (`bn`) UI strings | Implemented |
| `public/` | Public static assets | Implemented |
| `scripts/` | Optional verification scripts | Implemented |
| `docs/` | Project/design/localization/architecture documentation | Implemented |

Empty folders observed during the architecture planning baseline were `src/constants/`, `src/hooks/`, `src/utils/`, `src/app/design-system/`, `src/app/login/`, `src/app/register/`, `public/images/`, and `public/logos/`. They do not define current functionality and should not receive code without an identified owner and need.

## Root folder responsibilities

| Path | Responsibility |
|---|---|
| `src/` | Application source and current frontend architecture |
| `messages/` | Locale catalogs |
| `public/` | Browser-public static assets; never private uploads |
| `scripts/` | Local/CI verification tools; not runtime application code |
| `docs/` | Maintained project and architecture documentation |
| `node_modules/`, `.next/` | Generated dependency/build state; excluded from source ownership |
| `prisma/` | Not present; defer until database work is assigned |
| `tests/` | No dedicated test tree currently; test strategy uses existing scripts first |

Root configuration files (`package.json`, lockfile, `next.config.mjs`, `eslint.config.mjs`, `jsconfig.json`, `components.json`) retain their current responsibilities. This architecture phase does not change them.

## Core business modules and ownership

| Module | Current ownership/status |
|---|---|
| 01 Interactive Family Tree | `src/features/family-tree/`; tree, members, relationships, invitations and current fictional member data |
| 02 Family Social & Communication | `src/features/social-feed/`, `src/features/messaging/`, and the current Emergency Feed workflow |
| 03 Event Management | `src/features/events/` |
| 04 AfterLife Death Vault & Digital Legacy | `src/features/death-vault/`; frontend-only local demo, not secure storage/release |
| 05 Family Management | Planned capability; no dedicated implementation feature currently |
| 06 Family Health & Care Management | `src/features/family-care/`; fictional client-side preview |
| 07 Digital Memorial | Planned capability; no dedicated implementation feature currently |
| 08 Emergency Bridge | Planned and distinct from the current Emergency Feed; no QR/profile/rescuer-report implementation found |

The existing `src/features/emergency/` owns an emergency post/feed and incident coordination preview: cards, create/edit dialog, workspace, in-memory context, coordination utilities, and `src/mocks/emergency.js`. The current `/emergency` route presents this Emergency Feed capability, which belongs to Module 02. Do not describe it as an implemented Emergency Bridge. A future ownership split requires a separate approved migration that preserves current URLs and behavior.

## Supporting capabilities

Authentication (`src/features/auth/`) is a frontend demonstration. Dashboard, Profile, Settings, Notifications, Landing Page, Localization, and Design System are supporting capabilities, not additional core business modules. The Design System route is temporary and must be removed or access-restricted before public production deployment, as the README states.

## Current versus planned functionality

Current routes and feature screens demonstrate UI and in-memory behavior using fictional data. They do not create persistent accounts, send email, enforce real user permissions, store family records, deliver emergency alerts, persist messages, or securely release legacy assets. Family Management, Digital Memorial, and Emergency Bridge are planned ownership areas only. This documentation does not authorize implementing them.

## Client/server boundaries

- `src/app/` owns route composition and server-rendered metadata/layouts.
- Client Components own interactive demo state and browser-only interactions.
- Client role selectors, hidden controls, mock grants, and client validation are not authorization.
- Future identity must be validated on the server. Protected reads and writes must check authorization server-side for the requested resource.
- Future Prisma, secrets, storage credentials, and sensitive operations must remain in server-only modules and must never enter a client import graph.
- Production data paths must not depend on `src/mocks/`.

## Future full-stack direction

When separately assigned, a modest extension can add `prisma/` for schema/migrations; `src/server/` for cross-cutting DB/auth/storage/logging infrastructure; feature-local server operations where justified; and `tests/` for repeatable unit/integration/e2e checks. Real-time transport, background jobs, private storage, email, and audit logging are deferred until requirements justify them. Use MySQL and Prisma as planned; do not introduce a separate backend application or microservices.

## Architecture decisions

1. **Retain `src/features/`.** It is already the predictable ownership boundary; renaming it provides no demonstrated technical benefit.
2. **Use a modular monolith target.** The team and current single Next.js application do not justify distributed services or their operational overhead.
3. **Layer by need.** Keep pure rules, validation, server operations, and UI distinct where this improves testability/security, without creating empty boilerplate folders.
4. **Keep `app/` orchestration-focused.** Route metadata and feature composition belong there; domain workflows do not.
5. **Treat mock state as preview state.** It cannot establish durable state, identity, or access control.
6. **Refactor regression-first.** Capture routes and important interactions before file moves, route migration, or component extraction.

See [Module Boundaries](MODULE_BOUNDARIES.md) and [Testing and Migration](TESTING_AND_MIGRATION.md) for dependency and validation details.
