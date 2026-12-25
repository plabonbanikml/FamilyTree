# Family Tree & Family Management Reference

> **Status:** Complete and merged to `dev/amanna`, `develop`, and `main`.
> **Stack:** Next.js App Router, React 19, JavaScript (with incremental TypeScript via `tsconfig.json`), Prisma + MariaDB, Better Auth, `next-intl` (`en` / `bn`).
> **Last audited:** 2026-12-19.

Read this file before modifying `src/features/family-tree/`, `src/features/family-management/`, or any `/api/family-*` endpoint so completed architecture, security checks, and database flows are preserved without duplication or regression.

---

## High-Level Architecture

- **Dual-mode support with strict separation:**
  - **Authenticated database spaces (`space.isDbSpace === true`):** Load real records from MariaDB via `/api/family-spaces`, `/api/family-spaces/[spaceId]?limit=2000`, and feature APIs. Identity uses `sessionUserId` and `space.myLinkedPersonId` (never `DEMO_ACCOUNT_ID`).
  - **Local development/demo spaces (`!space.isDbSpace`):** Remain isolated in client workspace storage (`DEMO_ACCOUNT_ID` only) for unauthenticated previews.
- **No `@/mocks/familyTree` leaks in core tree rendering:** `MemberDetails.jsx` derives profile links solely from `showProfileLink` passed by `FamilyTreePage.jsx`; `memberPortraits.js` relies on `customPhoto`, `findKinship`, and `member.roleKey` (plus static fallback portraits for legacy demo IDs).
- **Dev loopback fix:** `next.config.mjs` (`skipProxyUrlNormalize`) and `src/proxy.js` prevent English route redirect loops when running the dev server on `127.0.0.1` vs `localhost`.

---

## File-by-File Map: `src/features/family-tree/` (29 files)

### Components (13 files)

| File | Responsibility & Key Invariants |
|---|---|
| `components/FamilyTreePage.jsx` | Page orchestrator for Tree, List, and Manage views, space switcher, search overlay, branch filter, mobile bottom sheet, and Manage Spaces drawer. Shows Admin/Owner approval tab (`["OWNER", "ADMIN"].includes(space.role)`), load-error retry banner, and 2,000-member preview limit notice (`hasMorePeople` / `totalPeople`). Passes `canEdit`, `showProfileLink`, and role-gated `onQuickAdd` to all 3 `MemberDetails` instances. |
| `components/TreeCanvas.jsx` | Interactive SVG + card canvas with ambient watermark, visible-member culling, partner heart badges, generation row badges, floating controls, and legend. Consumes `roleKeyMap` precomputed once by `buildRoleKeyMap()` instead of calling `findKinship()` per card. |
| `components/TreeMemberNode.jsx` | Individual member card (`176×108`). Uses precomputed `roleKey` prop (with fallback), generation theme ring/accent, `unoptimized` for `data:` and `/api/` portrait URLs, `YOU` badge, lifespan, and collapsed descendant badge. |
| `components/TreeMinimap.jsx` | Draggable overview minimap showing nodes, connections, and live viewport rectangle; delegates panning via `onPanToCanvasPoint`. |
| `components/MemberDetails.jsx` | Right-rail / mobile-sheet detail panel composing header banner, action buttons, interactive Bengali/English kinship calculator (`useFamilyTreeKinship`), quick-add buttons, facts, and connections. |
| `components/MemberDetailsActions.jsx` | Manage Relationships, Edit, View Profile (`showProfileLink`), Collapse/Expand Descendants, and Memorial link (for deceased members). |
| `components/MemberDetailsConnections.jsx` | Scrollable list of clickable confirmed connections (parents, children, partner, guardian/step/other links) with portraits. |
| `components/MemberDetailsFacts.jsx` | Metadata grid (UID, birth year, death year, restricted badge) and biography; hides `<dl>` box when no facts exist (`hasFacts` guard). |
| `components/MemberList.jsx` | Searchable, paginated member list (50 at a time) using precomputed `roleKeyMap` and portrait `unoptimized` handling. |
| `components/AddMemberDialog.jsx` | Dual-path create dialog with `pending` close/cancel lock and year range `1000..currentYear`. For `OWNER`/`ADMIN` DB spaces calls `POST .../people/quick-add`; for regular `MEMBER` DB spaces calls `POST .../people` (creates a real `DRAFT` without showing relationship selector). Hides local base64 photo picker on DB spaces so uploads are never silently dropped. |
| `components/EditMemberDialog.jsx` | Async edit dialog with `saving` lock and year range `1000..currentYear`. Initializes `gender` from `member?.gender || "unspecified"` (never `inferGender`) and tracks `genderTouched` so untouched edits never persist guessed gender, while explicitly selecting `unspecified` clears gender (`null`). |
| `components/RelationshipPanel.jsx` | Propose, correct, remove, approve, and decline relationships. Calls `POST .../relationship-proposals` and `PATCH .../relationship-proposals/[proposalId]` for DB spaces with `savingRef` double-submit protection and refreshes via `onRefresh`. |
| `components/PersonReviewPanel.jsx` | Draft publishing, person claim request/review, **Duplicate Check & Merge** (with candidate details: name, birth year, UID, linked status; merge confirmation; linked-source safety; and **Undo Merge** list), plus **DB Change History** (latest 50 `auditEvents`). Uses `AbortController` and stale-request refs. |

### Hooks (2 files)

| File | Responsibility & Key Invariants |
|---|---|
| `hooks/useFamilyTreeWorkspace.js` | Exports `useFamilyTreeWorkspace`, `useFamilyTreeSpace`, and `useFamilyTreeKinship`. Loads DB spaces via `?limit=2000`, preserves previously loaded spaces on transient network errors while exposing `loadError` + `retryLoadSpaces`, handles server GEDCOM export (`GET .../gedcom`) and DB import (`POST .../gedcom`), handles `saveMember` (including optional `gender: null`), handles draft `onAdded`, and isolates `selfId` between DB and demo spaces. |
| `hooks/useTreeCanvasViewport.js` | Viewport state, `ResizeObserver`, `Ctrl/⌘ + wheel` zoom (`{ passive: false }`), pointer drag pan, 2-finger pinch zoom, touch double-tap zoom, inertia `requestAnimationFrame` cleanup on unmount, and functional-update `zoomBy`. |

### Domain Rules (4 files — pure JS, React-free)

| File | Responsibility & Key Invariants |
|---|---|
| `domain/relationships.js` | Relationship types (`parent`, `adoptiveParent`, `stepParent`, `partner`, `guardian`, `reportedSibling`, `reportedRelative`), cycle/duplicate validation (`validateRelationship`), deterministic `spouseIds.sort()`, lower-median partner-anchored generation projection, and final descendant row propagation. |
| `domain/branches.js` | `visibleBranchIds`, `visibleTreeIds` (single-pass descendant adjacency, stale/draft `rootId` guard, iterative orphan married-in spouse cleanup), and `hiddenDescendantCount`. |
| `domain/merge.js` | `planPersonMerge`: remaps edges from `sourceId` to `targetId`, skips self-edges created by links between duplicate records (incrementing `duplicates` instead of throwing `mergeConflict`), and validates every remaining edge. |
| `domain/personDetails.js` | `parsePersonDetails`: validates `birthYear` / `deathYear` (`1000..currentUTCYear`, `deathYear >= birthYear`), `biography` (max 500 chars), and `visibility` (`FAMILY` / `RESTRICTED`). |

### Utilities (5 files)

| File | Responsibility & Key Invariants |
|---|---|
| `utils/familyTree.js` | `getTreeLayout` (barycentric sweeps, couple/hub grouping, connected-component final sort so spouses stay adjacent, fixed `NODE_SPACING = 212` centered rows), `getTreeConnections` (directed `parent:${from}:${to}` keys, sorted undirected `partner` keys), `getTreeParentRoutes` (90° orthogonal `V/H/V` routes with collision-free bus lanes and stable focus-mode junctions), `fitTransform`, `clampZoom`. |
| `utils/relationshipCalculator.js` | `inferGender` (explicit `gender` & `roleKey` first, expanded EN/BN first names), O(V+E) BFS with index-pointer queue and `parentMap`, `classifyKinship` (South Asian/Bengali terms including `stepMother`/`stepFather`/`stepDaughter`/`stepSon`), `findKinship`, and `buildRoleKeyMap(selfId, members)`. |
| `utils/gedcom.js` | Standards-compliant GEDCOM 5.5.1 exporter and parser preserving **all 7 relationship types** (`parent`, `adoptiveParent`, `stepParent`, `partner`, `guardian`, `reportedSibling`, `reportedRelative`) and handling children with 3+ parents. |
| `utils/memberPortraits.js` | `getMemberPortrait`, `getSmartRoleKey`, and `getGenerationTheme`. |
| `utils/connectionStyle.js` | Shared SVG/line styling helpers for tree connections. |

### Server Services (5 files — `server-only`, MariaDB + Prisma)

| File | Responsibility & Key Invariants |
|---|---|
| `server.js` | Public server barrel exporting helpers from `tree.js`, `people.js`, `duplicates.js`, and `gedcom.js`. |
| `server/tree.js` | `TO_DB_TYPE`, `safeEdge`, `visiblePersonWhere`, `getFamilyTree` (returns up to `2,000` published members, `totalPeople`, `hasMorePeople`, drafts, proposals, claims, latest 50 `auditEvents`, and privacy-scoped `customPhoto` respecting `visibleToFamily`), `searchFamilyPeople`, `getFamilyBranch`, `addPerson` (saves `gender`), `renamePerson` (uses `PERSON_SELECT` so `customPhoto` is preserved after edit), `proposeRelationship`, `reviewRelationshipProposal`. |
| `server/people.js` | `listPersonClaims`, `publishPerson`, `requestPersonClaim`, `reviewPersonClaim` (`Serializable` transactions, audit events, family notifications). |
| `server/duplicates.js` | `findPossibleDuplicates`, `mergePeople` (rejects linked sources, `Serializable`), `listReversibleMerges`, `undoPeopleMerge`. |
| `server/gedcom.js` | `exportFamilyGedcom` (`RepeatableRead` snapshot scoped to viewer permissions, **no 2,000-member cap**); `importFamilyGedcom` (`Serializable` transaction, 500-row batched `createMany`, `parsePersonDetails`, UID collision deduplication, `validateRelationship` cycle/edge rejection, audit event). |

---

## Connected Family Management Files: `src/features/family-management/` (10 files)

| File | Responsibility |
|---|---|
| `components/FamilyAccessPanel.jsx` | Opened from Manage Spaces drawer on `/family-tree`. In DB mode connects directly to `GET /api/family-memberships`, `POST /api/family-spaces` (create), `POST /api/family-invitations/accept` (join by code), `POST .../membership/activate`, and `POST .../membership/leave` (hidden for `OWNER`). Preserves local demo fallback when unauthenticated. |
| `components/FamilyInvitationPanel.jsx` | DB invitation list/create/revoke (`GET`/`POST .../invitations`, `PATCH .../invitations/[invitationId]`) plus Owner/Admin join request **Approve** (`APPROVED`), **Decline** (`DECLINED`), and **Revoke Access** (`REVOKED`) controls via `PATCH .../memberships/[userId]`. |
| `components/FamilyStorageRecovery.jsx` | Recovery UI if local workspace storage is corrupted. |
| `hooks/useFamilyWorkspace.js` | Shared workspace store, `replaceSessionFamilySpaces`, `updateWorkspace`, `updateActiveSpace`, and session stability across updates. |
| `domain/workspace.js` | Local demo workspace state transitions. |
| `client.js` / `server.js` | Narrow public client/server barrels. |
| `server/spaces.js`, `server/invitations.js`, `server/joinAttempts.js` | DB space management, invitation code hashing/rate limiting, and membership lifecycle transactions. |

---

## `/api/family-*` Route Coverage (28 route files)

### Connected to UI (24 route files)
- **Spaces & Membership:**
  - `GET` / `POST /api/family-spaces`
  - `GET /api/family-spaces/[spaceId]`
  - `GET /api/family-memberships`
  - `POST /api/family-invitations/accept`
  - `POST /api/family-spaces/[spaceId]/membership/activate`
  - `POST /api/family-spaces/[spaceId]/membership/leave`
  - `GET /api/family-spaces/[spaceId]/memberships`
  - `PATCH /api/family-spaces/[spaceId]/memberships/[userId]`
- **Invitations:**
  - `GET` / `POST /api/family-spaces/[spaceId]/invitations`
  - `PATCH /api/family-spaces/[spaceId]/invitations/[invitationId]`
- **People, Drafts & Reviews:**
  - `POST /api/family-spaces/[spaceId]/people`
  - `POST /api/family-spaces/[spaceId]/people/quick-add`
  - `PATCH /api/family-spaces/[spaceId]/people/[personId]`
  - `POST /api/family-spaces/[spaceId]/people/[personId]/publish`
  - `GET /api/family-spaces/[spaceId]/claims`
  - `POST /api/family-spaces/[spaceId]/people/[personId]/claims`
  - `PATCH /api/family-spaces/[spaceId]/claims/[claimId]`
- **Duplicates & Merge:**
  - `GET /api/family-spaces/[spaceId]/people/[personId]/duplicates`
  - `POST /api/family-spaces/[spaceId]/people/merge`
  - `GET /api/family-spaces/[spaceId]/people/merges`
  - `POST /api/family-spaces/[spaceId]/people/merges/[mergeEventId]/undo`
- **Relationships:**
  - `POST /api/family-spaces/[spaceId]/relationship-proposals`
  - `PATCH /api/family-spaces/[spaceId]/relationship-proposals/[proposalId]`
- **GEDCOM:**
  - `GET` / `POST /api/family-spaces/[spaceId]/gedcom` (import limit: `8 MiB`)

### Backend-ready, not yet called by UI (4 route files)
- `GET /api/family-invitations`
- `POST /api/family-spaces/[spaceId]/ownership`
- `GET /api/family-spaces/[spaceId]/people/search`
- `GET /api/family-spaces/[spaceId]/branches`

---

## Known Limits & Cross-Module Notes

- **UI preview cap:** The interactive canvas/list preview loads up to **2,000 published members** (`limit=2000`) and displays a notice showing `totalPeople` when truncated. Server-side **GEDCOM export** has no 2,000 cap and exports every authorized member from a single `RepeatableRead` snapshot.
- **GEDCOM import limit:** `POST /api/family-spaces/[spaceId]/gedcom` enforces an **8 MiB** request body limit.
- **Unlinked `Person` portraits:** `Person` rows without a `linkedUserId` do not yet have a dedicated photo column/table; portraits come from `linkedUser.image` or `ProfileImage` (respecting `visibleToFamily`).
- **Loose cross-module `personId` references:** `EventGuest.personId`, `CelebrationWish.targetPersonId`, `CareAccessGrant.recipientPersonId`, `CarePrescription.recipientPersonId`, and `CareTask.recipientPersonId` are currently plain `VARCHAR(36)` columns without Prisma `@relation` FKs to `Person`.
- **Auth verification toggle:** Local demo setup keeps email verification disabled (`requireEmailVerification: false` in Better Auth config); re-enable before public production deployment.

---

## Verification Commands

```powershell
npx eslint src/features/family-tree/ src/features/family-management/components/FamilyInvitationPanel.jsx src/features/family-management/components/FamilyAccessPanel.jsx
npx tsc --noEmit
node scripts/verify-family-tree-layout.cjs
node scripts/verify-family-tree-logic.cjs
node scripts/verify-family-tree-security.cjs
node scripts/verify-family-workspace-storage.cjs
npm run db:verify   # requires local MySQL/MariaDB on 127.0.0.1:3306
npm run build
```

Translation parity between `messages/en.json` and `messages/bn.json` is verified by `scripts/verify-family-tree-logic.cjs` (3,008 keys at last audit).
