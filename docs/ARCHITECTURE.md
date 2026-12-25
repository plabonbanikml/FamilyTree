# FamilyTree architecture

One Next.js App Router application contains the UI, API routes, feature code, Better Auth, and Prisma access. English pages have unprefixed URLs; Bengali pages use `/bn`. API URLs have no locale prefix.

```mermaid
flowchart LR
  Browser --> Pages["src/app/[locale] pages"] --> Features["src/features UI"]
  Features --> API["src/app/api routes"]
  API --> Session["Better Auth session"]
  API --> Access["Family-space access checks"]
  Session --> Prisma["Prisma client"]
  Access --> Prisma --> MySQL[(MySQL)]
  Responder["Public responder"] --> Bridge["Public Bridge token API"] --> Prisma
```

Protected endpoints derive identity from the server session and must authorize each requested resource. The public Emergency Bridge token endpoint serves limited card information and records scan logs. A development demo user is not an authenticated database user.

## Code ownership

| Path | Responsibility |
|---|---|
| `src/app/` | Routes, layouts, metadata, boundaries, and feature composition; `src/app/api/` contains route handlers |
| `src/features/` | Feature UI, rules, validation, state, and feature-owned server operations |
| `src/components/ui/` | Domain-independent primitives |
| `src/components/shared/`, `src/components/layout/` | Shared UI and shell; no feature business rules |
| `src/lib/` | Shared server infrastructure, including Prisma and protected API helpers |
| `src/mocks/` | Fictional development data; never production authorization |
| `src/i18n/`, `messages/` | Locale routing and translations |
| `prisma/` | Authoritative schema and migration history |

## Module boundaries

- **Interactive Family Tree** owns people, relationships, claims, tree display, and review rules in `src/features/family-tree/`.
- **Family Social & Communication** owns posts, friends, messaging, groups, rooms, and Emergency Feed in `social-feed/`, `friends/`, `messaging/`, and `emergency/`.
- **Event Management** lives in `events/`.
- **AfterLife Death Vault & Digital Legacy** lives in `death-vault/`; its current UI is a local preview.
- **Family Management** owns spaces, invitations, membership, and ownership in `family-management/`; its workspace UI (create, join, activate, leave, invite, approve/decline/revoke) is connected to server APIs for database spaces (only ownership transfer remains unconnected). See [FAMILY_TREE.md](FAMILY_TREE.md).
- **Family Health & Care Management** lives in `family-care/`; some flows use API persistence and some controls remain local.
- **Digital Memorial** lives in `memorial/` as a preview.
- **Emergency Bridge** lives in `emergency-bridge/`; it is distinct from Emergency Feed.

Features may compose shared UI and use `@/` imports. A feature must not deep-import another feature's private components, hooks, context, utilities, or server implementation. Use a narrow public interface for genuine collaboration. Keep client-safe exports separate from server-only code; client components must never import Prisma or secrets. Preserve existing cross-feature imports until they have a focused migration and regression check. Avoid circular dependencies.

The app route group currently disables unfinished application pages outside development. Protected APIs have a separate real-session requirement. Server data and fictional preview state must stay distinct. See [BACKEND.md](BACKEND.md) for which current UI actions actually call APIs.
