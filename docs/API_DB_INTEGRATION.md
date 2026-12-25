# API & Database Integration Report

> **Date:** 2026-12-24  
> **Migration:** `20261224184819_add_self_hosted_auth_webrtc_and_photo_id` (adds `UserTotp`, `UserRecoveryCode`, `RtcRoomPeer`, `RtcSignal`, and `EmergencyBridgeCard.photoReferenceStorageKey`; total 69 Prisma models across 21 migrations). See [SELF_HOSTED_INFRASTRUCTURE.md](SELF_HOSTED_INFRASTRUCTURE.md) for self-hosted setup.  
> **Status:** Route implementation and schema coverage are extensive, but end-to-end readiness must be distinguished from source-level verification. Browser/service/database claims below require an isolated database and explicit test run; they must not be inferred from a successful schema inspection.

---

## 1. Prisma Schema & Relational Changes

All new foreign keys strictly use `@db.VarChar(36)` matching `User.id` and `FamilySpace.id`, with `onDelete: Cascade` for owned trees and `onDelete: SetNull` for optional audit/reporter history.

### 1.1 Existing Model Updates
- **`FamilyEvent`**: Added `coOrganizersJson Json?` so co-organizer assignments persist in MariaDB.
- **`User`**: Added back-relations for `deathVault`, `vaultRoles`, `vaultItemRecipients`, `vaultReports`, `vaultVotes`, `vaultManualVotes`, `vaultReportCooldowns`, `vaultAuditLogs`, `memorialProfile`, `memorialVerifications`, `memorialReports`, `memorialVotes`, `memorialCandles`, `memorialTributes`, `moderatedTributes`, and `memorialAuditEvents`.
- **`FamilySpace`**: Added `deathVaults DeathVault[]` and `memorialProfiles MemorialProfile[]`.

### 1.2 Death Vault & Beneficiary Access (10 Models, 7 Enums)
Enums: `VaultMemberRole`, `VaultAcceptanceStatus`, `VaultItemCategory`, `VaultItemPriority`, `VaultReleaseRule`, `VaultProtocolStatus`, `VaultVoteDecision`.

| Model | Purpose | Key Constraints / Relations |
|---|---|---|
| `DeathVault` | Private legacy vault (1 per user) | `ownerUserId @unique`, FK `spaceId -> FamilySpace`, stores `pinHash` (`scrypt`), `accessKeyHash` (`sha256`), `accessKeyHint`, `heartbeatDays`, `coolingDays` |
| `VaultRoleAssignment` | Beneficiary or Trusted Verifier | `@@unique([vaultId, userId])` (DB-level conflict-of-interest guard), `acceptanceStatus`, `accessKeyVerifiedAt`, `triageCompletedJson` |
| `VaultItem` | Encrypted legacy document/note | Stores AES-256-GCM `noteCiphertext`, `noteIv`, `noteAuthTag`, `keyVersion`, `releaseRule`, `releaseDate`, `manualReleasedAt` |
| `VaultItemRecipient` | Assigned beneficiaries per item | `@@unique([itemId, beneficiaryUserId])` |
| `VaultAttachment` | Private file metadata (`<= 5`/item) | `storageKey @unique` (files stored outside `public/` under `storage/vault-attachments/`), `sha256` |
| `VaultReleaseCase` | Passing report & release lifecycle | `vaultId @unique`, `status` (`ACTIVE`/`VERIFYING`/`COOLING`/`RELEASED`/`FROZEN`), 30-day `expiresAt`, `coolingEndsAt`, evidence key |
| `VaultVerificationVote` | Independent verifier decision | `@@unique([releaseCaseId, verifierUserId])` |
| `VaultManualReleaseVote` | 2nd quorum for `MANUAL` items post-release | `@@unique([itemId, verifierUserId])` |
| `VaultReportCooldown` | Anti-spam cooldown after owner dispute | `@@unique([vaultId, reporterUserId])` |
| `VaultAuditLog` | Immutable security & protocol log | Indexed on `[vaultId, createdAt]` |

### 1.3 Digital Memorial (9 Models, 6 Enums) — Separate from Death Vault
Enums: `MemorialAudience`, `MemorialStage`, `MemorialEntryCategory`, `MemorialVisibility`, `MemorialMediaKind`, `MemorialVoteDecision`.

| Model | Purpose | Key Constraints / Relations |
|---|---|---|
| `MemorialProfile` | Private life archive (1 per user) | `ownerUserId @unique`, FK `spaceId -> FamilySpace`, strict opt-in defaults (`publishMemorial`, `autoPostToFamily`, `allowAiCompanion` = `false`), `inviteToken @unique` |
| `MemorialEntry` | Archive story/memory item | Default `visibility = PRIVATE`, `allowAi = false`, FK `profileId` |
| `MemorialMedia` | Image/video attachment metadata | `storageKey @unique`, `sha256`, FK `entryId` |
| `MemorialVerifier` | Independent Trusted Verifiers | `@@unique([profileId, userId])` |
| `MemorialPassingReport` | Passing report & cooling-off state | `profileId @unique`, 30-day `expiresAt`, `coolingStartsAt`/`coolingEndsAt` |
| `MemorialVerificationVote` | Verifier decision vote | `@@unique([reportId, verifierUserId])` |
| `MemorialCandle` | 1 candle per user per memorial | `@@unique([profileId, userId])` |
| `MemorialTribute` | Tribute wall messages | Author/moderator moderation (`hiddenAt`, `hiddenByUserId`) |
| `MemorialAuditEvent` | Immutable audit history | Indexed on `[profileId, createdAt]` |

---

## 2. Security & Crypto Hygiene

- **`src/lib/vaultCrypto.js` (`server-only`)**:
  - AES-256-GCM encryption/decryption for `VaultItem.note` using `VAULT_ENCRYPTION_KEY` (64-hex, fail-closed if missing/invalid).
  - `scrypt` + 16-byte random salt + `timingSafeEqual` for optional 4–6 digit PINs.
  - `sha256` hashing & constant-time verify for `FT-VAULT-...` Access Keys.
  - HMAC-SHA256 signed 15-minute `HttpOnly; SameSite=Lax` cookie (`vault_unlocked`, `Secure` in production) for server-side PIN locking.
  - Magic-byte file type inspection (`PDF`, `PNG`, `JPEG`, `WEBP`), rejecting spoofed MIME types.
- **`.gitignore`**: Added `/storage/` so private uploaded files are never committed.
- **`.env.example`**: Added `VAULT_ENCRYPTION_KEY=""` placeholder (local `.env` updated with a generated 64-hex key without overwriting existing values).
- **Member Departure Lifecycle**: Wired `closeVaultMemberAccess` and `closeMemorialMemberAccess` into `closeDepartingMemberWork` in `src/features/family-management/server/invitations.js`.

---

## 3. Broken / Disconnected Existing APIs Fixed

| Area | Before (Problem) | After (Fix) |
|---|---|---|
| `POST /api/events/wishes` | Required `targetName`, but UI sent `recipientName` and faked success toast on error | Accepts `targetName \|\| recipientName`, returns `{ wishId, wish }`. `useEventsWorkspace.js` sends `targetName` + `targetPersonId` and shows real error toast on failure |
| `POST /api/events/[eventId]/duplicate` | Returned `{ eventId, name, start }` instead of serialized event object | Uses shared `src/features/events/server/serialize.js` and returns `{ event, eventId, name, start }` including `coOrganizers` & `coverUrl` |
| `POST /api/events` & `PATCH /api/events/[eventId]` | `readJson` capped at `25 KB` (breaking base64 covers/photos); missing `editComment`, `deleteComment`, `closePoll`, `addAgendaItem`, `addCoOrganizer`, full edit fields, and returned only `{ ok: true }` | Raised limit to `2_000_000` bytes; implemented all missing workspace actions + full edit fields; returns `{ ok: true, event }` |
| `useEventsWorkspace.js` + `useEventWorkspace.js` + Event tabs | Workspace actions (RSVP, task toggle, agenda, budget, expense, contribution, poll, comment edit/delete, photo, co-organizer) mutated React state only | Wired `patchEvent` so every workspace action persists to MariaDB via `PATCH /api/events/[eventId]` |
| `POST /api/emergency-bridge` | Create card stored non-canonical visibility keys and skipped `age`, `conditions`, `contactsJson`, `automationJson` | Stores canonical `visibilityJson`, `automationJson`, `contactsJson`, `conditions`, and `age` |
| `POST /api/emergency-bridge/alert` | Imported mock `INITIAL_BRIDGE_PROFILES` fallback and did not create a real `EmergencyAlert` when `autoPostEmergencyFeed` was enabled | Removed mock fallback (returns `404` if no active DB card matches), persists `EmergencyBridgeLog`, and creates a real `EmergencyAlert` row returning `emergencyAlertId` |
| `POST /api/friends` | `action: "request"` could create a duplicate reverse row if target already had a `PENDING` or `ACCEPTED` request | Checks reverse `(targetId, userId)` first: returns `409` if already `ACCEPTED`, or auto-accepts if target already sent `PENDING` |

---

## 4. New API Endpoints Created (`29` Route Files)

### 4.1 Death Vault (`14` Route Files)
Server services: `src/features/death-vault/server/{vault,protocol,attachments}.js`, barrel `src/features/death-vault/server.js`.

| Route | Methods | Auth / Rule |
|---|---|---|
| `/api/death-vault` | `GET`, `POST`, `PATCH`, `DELETE` | Owner only; `GET` runs lazy atomic `COOLING -> RELEASED` & 30-day `VERIFYING -> ACTIVE` expiry and hides notes unless PIN cookie is unlocked; `PATCH` edit-locked (`409`) during `VERIFYING`/`COOLING`; `DELETE` requires `ACTIVE` + PIN/Access Key verification |
| `/api/death-vault/verify-pin` | `POST` | Owner only; 5-attempt lockout; sets signed 15-min `HttpOnly` cookie |
| `/api/death-vault/lock` | `POST` | Clears `vault_unlocked` cookie |
| `/api/death-vault/reset-pin` | `POST` | Owner only; verifies `FT-VAULT-...` Access Key |
| `/api/death-vault/roles` | `PUT` | Owner only; active `FamilySpace` members only; COI overlap rejected (`409`) |
| `/api/death-vault/items` | `POST` | Owner only; encrypts `note` with AES-256-GCM |
| `/api/death-vault/items/[itemId]` | `PATCH`, `DELETE` | Owner only; edit-locked during active report; cleans up disk files after DB commit |
| `/api/death-vault/items/[itemId]/manual-release` | `POST` | Owner immediate OR `>= 2` active Trusted Verifiers post-`RELEASED` |
| `/api/death-vault/items/[itemId]/attachment` | `POST` | Owner only; `multipart/form-data`, max `5` files/item, `<= 8 MiB`, magic-byte verified |
| `/api/death-vault/attachments/[attachmentId]` | `GET`, `DELETE` | `GET`: Owner OR released eligible Beneficiary (`X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`); `DELETE`: Owner |
| `/api/death-vault/protocol/report` | `POST` | Active `FamilySpace` member (`!== owner`); optional evidence file; enforces `VaultReportCooldown` (`429`) |
| `/api/death-vault/protocol/verify` | `POST` | Active independent Trusted Verifier (`!== reporter`); supports `ACCEPTED`/`REJECTED`/`WITHDRAW` with automatic `COOLING <-> VERIFYING` transitions |
| `/api/death-vault/protocol/dispute` | `POST` | Owner only; `freeze` (`FROZEN`) or `clear` (`ACTIVE`, resets stale votes, adds cooldown, unlinks evidence file) |
| `/api/death-vault/protocol/evidence/[caseId]` | `GET` | Strictly Owner, Reporter, or active Trusted Verifier (denied to Beneficiaries) |

### 4.2 Beneficiary Access (`4` Route Files)

| Route | Methods | Auth / Rule |
|---|---|---|
| `/api/beneficiary-access` | `GET` | Active space member assigned as Beneficiary or Verifier; runs lazy atomic transition; decrypts notes strictly when released & eligible |
| `/api/beneficiary-access/[vaultId]/acceptance` | `PATCH` | Assigned Beneficiary (`ACCEPTED`/`DECLINED`; notifies Owner on `DECLINED`) |
| `/api/beneficiary-access/[vaultId]/unlock-key` | `POST` | Assigned Beneficiary; verifies `FT-VAULT-...` key against `accessKeyHash` |
| `/api/beneficiary-access/[vaultId]/triage` | `PATCH` | Assigned Beneficiary; persists First-48-Hours checklist (`triageCompletedJson`) |

### 4.3 Digital Memorial (`11` Route Files)
Server services: `src/features/memorial/server/{memorial,protocol}.js`, barrel `src/features/memorial/server.js`.

| Route | Methods | Auth / Rule |
|---|---|---|
| `/api/memorial` | `GET`, `POST`, `PATCH`, `DELETE` | Owner only; strict opt-in defaults; lazy atomic `COOLING -> PUBLISHED` & 30-day expiry |
| `/api/memorial/entries` | `GET`, `POST` | Owner only; defaults to `PRIVATE` & `allowAi: false` |
| `/api/memorial/entries/[entryId]` | `PATCH`, `DELETE` | Owner only; `409` locked during `VERIFYING`/`COOLING`/`PUBLISHED` |
| `/api/memorial/verifiers` | `PUT` | Owner only; active `FamilySpace` members excluding self |
| `/api/memorial/reports` | `POST` | Active `FamilySpace` member (`!== owner`) |
| `/api/memorial/reports/vote` | `POST` | Active independent verifier (`!== reporter`); `ACCEPTED`/`REJECTED`/`WITHDRAW` |
| `/api/memorial/reports/dispute` | `POST` | Owner only; `freeze` or `clear` |
| `/api/memorial/public/[profileId]` | `GET` | Audience-enforced (`FAMILY`, `INVITE`, `PUBLIC`) published memorial view |
| `/api/memorial/public/[profileId]/candle` | `POST` | Authenticated user; toggles 1 candle per user (`@@unique([profileId, userId])`) |
| `/api/memorial/public/[profileId]/tributes` | `POST` | Authenticated user; posts tribute wall message |
| `/api/memorial/public/[profileId]/tributes/[tributeId]` | `DELETE` | Author, active Memorial Verifier, or Space Owner/Admin |

---

## 5. Verification Results (2026-12-24)

| Command | Result |
|---|---|
| `npx prisma validate` | **PASS** |
| `npx prisma migrate dev --name add_death_vault_memorial_and_event_coorganizers` | **PASS** (migration applied, DB in sync) |
| `npx prisma generate` | **PASS** |
| `npm run db:verify` | **PASS** (`93/93` rows before/after, rolled back) |
| `node scripts/verify-api-and-db.cjs` | **PASS** (`19` new tables + `6` updated modules, COI/unique constraints, cascade deletes, AES-256-GCM + scrypt round-trip, `24/24` row counts unchanged) |
| `npm run lint` | **PASS** (`EXIT=0`) |
| `npx tsc --noEmit` | **PASS** (`EXIT=0`) |
| `npm run build` | **PASS** (`EXIT=0`, **`85/85` pages** generated in `2.3s`) |

## 6. Live UI ↔ API ↔ MariaDB E2E Status (2026-12-24)
- **Wired & Live E2E Verified (`17/17` core routes):**
  - `/death-vault`: `GET`, `POST`, `POST /items` (AES-256-GCM), hard reload persistence verified, `DELETE /api/death-vault` verified (PIN lock screen updated to server-side `POST /verify-pin` & `POST /reset-pin`; Dry-Run Simulation stays local-only).
  - `/beneficiary-access`: `GET /api/beneficiary-access` + `GET /api/death-vault` verified live (wired `acceptance`, `unlock-key`, `triage`, `protocol/report`, `protocol/verify`, `manual-release`).
  - `/memorial`: `GET`, `POST`, `POST /entries`, hard reload persistence verified, `DELETE /api/memorial` verified (wired `PATCH /api/memorial`, `PUT /verifiers`, `reports/dispute`, candle & tributes; Dry-Run Simulator stays local-only).
- **Remaining Enhancements (Non-blocking):**
  - Update legacy onboarding/delete-confirmation copy in `messages/en.json` & `messages/bn.json` that still references "local browser preview".
  - Register `VAULT_ROLE_ASSIGNED`, `VAULT_ROLE_DECLINED`, `VAULT_HEARTBEAT_WARNING`, `VAULT_PASSING_REPORTED`, and `VAULT_RELEASED` labels in Notification UI and `messages/en.json` + `messages/bn.json`.
  - Add memorial media upload endpoints (`entries/[entryId]/media` & `media/[mediaId]`) and grounded AI Q&A endpoint if desired.
