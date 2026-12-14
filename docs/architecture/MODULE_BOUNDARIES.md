# FamilyTree Module Boundaries

## Ownership

Core product modules:

1. **Interactive Family Tree** — `src/features/family-tree/`: tree display, member and relationship views, invitations and related family-code/member management when implemented.
2. **Family Social & Communication** — `src/features/social-feed/`, `src/features/messaging/`, and the current Emergency Feed capability. Emergency Feed belongs here; Emergency Bridge does not.
3. **Event Management** — `src/features/events/`.
4. **AfterLife Death Vault & Digital Legacy** — `src/features/death-vault/`; current UI is a local-only fictional preview.
5. **Family Management** — planned; no implementation folder should be created until assigned.
6. **Family Health & Care Management** — `src/features/family-care/`; current data/state are fictional and client-side.
7. **Digital Memorial** — planned; no implementation folder should be created until assigned.
8. **Emergency Bridge** — planned and distinct from Emergency Feed; no QR card, limited emergency profile, or rescuer reporting implementation was found.

Supporting features/capabilities are `auth`, `dashboard`, `profile`, `settings`, `notifications`, `landing`, `design-system`, and `i18n`. They support the product but are not independent core business modules.

## Current implementation and migration status

Current code groups emergency case creation/feed, incident workspace, volunteer/support tasks, updates, comments, mock context, and emergency rules in `src/features/emergency/`. `src/app/[locale]/(application)/[module]/page.js` dispatches `/emergency` to `EmergencyFeedPage`. The application layout mounts `EmergencyProvider`. `src/mocks/emergency.js` contains the preview members/categories/cases used by that workflow.

This code is Emergency Feed/incident coordination, not evidence of Emergency Bridge. A later approved migration may move the current feature to `features/emergency-feed/`, but that move is not part of this documentation phase. Keep the URL, translation namespace, provider behavior, mock workflow, and imports intact until the migration has a tested plan.

## Dependency direction

### Intended allowed directions

| Caller | Allowed dependencies |
|---|---|
| `src/app/` | Next.js routing APIs, locale/config, shared components, and feature public UI entry points for composition |
| A feature | Its own components, state, rules, validation, mocks/fixtures, and UI primitives |
| Feature UI | Domain-neutral `components/ui`, `components/shared`, locale-aware navigation and translations |
| Feature server code (future) | Its own rules/validation and `src/server/` infrastructure through server-only imports |
| `components/layout` | Shared UI primitives, config/navigation, localization |
| `components/shared` | Domain-neutral UI/framework primitives; no feature business policy |
| `components/ui` | React, Radix and styling utilities only |
| `src/server/` (future) | Server-only platform/database/storage/auth/logging infrastructure; no feature UI |
| Tests/scripts | Public behavior; private imports only for focused unit tests where necessary |

### Forbidden directions

| Caller | Do not depend on |
|---|---|
| Feature A | Feature B private components, context, hooks, utils, or server implementation |
| Client component | Prisma, credentials, server-only modules, or future `src/server/` internals |
| Pure domain rule | React, DOM/window, browser APIs, or Prisma |
| Shared UI | Business feature UI, data, or domain rules |
| Server infrastructure | Feature-specific UI/layout |
| Production server path | `src/mocks/` as its data source |
| Any authorization decision | Client-selected user ID, role, hidden control, or mock grant as trusted authority |
| Any module | Circular imports |

These are architecture rules, **not currently enforced by lint or a dependency checker**.

## Public interfaces and private implementation

Most current features export components directly from their implementation files. Do not add a barrel file to every feature by default. Where another feature genuinely needs a capability, define a narrow, documented interface. If client and server exports are both needed in the future, keep them separate, for example:

```text
features/<feature>/public/client.js
features/<feature>/public/server.js
```

The client entry must not re-export server code. The server entry must use the project’s supported server-only marker. Route pages may compose the feature’s public UI entry; features should not reach into each other’s private implementation.

## Shared UI and logic ownership

- `src/components/ui/`: generic primitives only.
- `src/components/shared/`: domain-neutral cross-feature elements/states/providers.
- `src/components/layout/`: shell, navigation, and layout UI.
- `src/lib/`: small, genuinely cross-cutting helpers. Feature-specific rules stay in their feature.
- Pure domain logic should avoid React/browser dependencies when practical so it can be unit-verified.
- Add hooks/context/domain/validation/server folders only when a concrete need exists.
- Do not add a service/repository wrapper around a simple operation unless it creates a meaningful security, transaction, testing, or maintenance boundary.

## Import aliases

- Continue using the configured `@/` alias for application imports.
- A feature may use its own implementation paths.
- Cross-feature imports should move toward documented public interfaces; do not block legitimate `app/` route composition.
- Do not use aliases to bypass ownership or server/client restrictions.

## Mock data ownership

`src/mocks/` is the current fictional preview-data source. Existing features import from it directly. Preserve these workflows during frontend refactoring. A future data-backed implementation must replace the production data path without treating mock records as persistent or trusted data.

Known ownership issue: `src/features/landing/content.js` re-exports `FAMILY_MEMBERS` from `src/mocks/familyTree.js`; `FamilyTreeIllustration` and `DashboardPage` consume the landing export, while family-tree UI and `ProfilePage` import the mock directly. Do not remove the re-export or change dashboard data source until the affected pages are regression-checked and ownership is explicitly chosen.

## Known existing boundary violations and temporary exceptions

The following are verified current cross-feature imports. They remain temporary exceptions until a separately approved migration removes or documents them; do not claim the proposed boundary is already enforced.

| Current import/use | Why it exists | Migration note |
|---|---|---|
| `src/features/dashboard/components/DashboardPage.jsx` → `features/auth/hooks/useDemoUser.js` | preview user display | keep dev demo behavior; later provide a narrow application identity projection |
| `DashboardPage.jsx` → `features/notifications/context/NotificationContext.jsx` | shared notification preview state | document provider/public hook or move orchestration to app boundary |
| `DashboardPage.jsx` → `features/landing/content.js` | family member display data | resolve ownership; avoid landing as a domain-data provider |
| `src/features/profile/components/ProfilePage.jsx` → social-feed context/utils | profile shares and feed mutations | preserve profile share behavior; define a narrow social-feed public client API before restriction |
| `src/app/[locale]/(application)/[module]/page.js` → multiple features | valid route composition in a generic dispatcher | this is an app-layer composition, not a feature-to-feature violation; migrate routes gradually |
| `src/app/[locale]/(application)/layout.js` → feature providers | application preview state setup | valid app composition; scope providers only after regression evidence |

## Current server infrastructure

The application currently uses API route handlers under `src/app/api/`, the shared Prisma client in `src/lib/prisma.js`, and shared session/family-space access helpers in `src/lib/`. Authentication is configured in `src/features/auth/server/`; feature-specific server operations may remain with their owning feature. Do not move these into a new `src/server/` layer without a concrete maintenance or security benefit.

Every protected read/write must authorize the requested resource on the server. Client components must not import Prisma, credentials, or server-only modules. `src/mocks/` remains fictional development/test data and must not become a production data source or authorization mechanism. For the current request path and persistence model, see [OVERVIEW.md](OVERVIEW.md) and [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md).

## Circular dependency and enforcement strategy

Keep dependency direction acyclic. Before adding enforcement, inventory current imports and temporary exceptions. Start with a report-only dependency scan, cover both `@/` aliases and relative imports, and ensure app-to-feature route composition remains allowed. After the approved migration phases remove the exceptions, use the existing ESLint setup or a deliberately selected dependency checker to fail private cross-feature imports, client-to-server imports, production mock imports, and cycles. No new enforcement rule is currently installed by this documentation work.
