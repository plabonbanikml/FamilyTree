# Death Vault & Beneficiary Access — Architecture & Schema Design

> **Status:** Design approved (Q1–Q32 locked). Implementation not yet started.
> **Scope:** Phase 1 covers **AfterLife Death Vault** and **Beneficiary Access** backed by MariaDB + Prisma + Better Auth. **Digital Memorial** uses a separate protocol and will be designed in Phase D.
> **Last updated:** 2026-12-19.

---

## 1. Locked Product & Security Decisions (Q1–Q32)

| # | Area | Approved Decision |
|---|---|---|
| **Q1** | Ownership Scope | One private `DeathVault` per `User` (`ownerUserId @unique`), linked to a `FamilySpace`. Every family member keeps a separate private vault while selecting roles from the shared tree. |
| **Q2** | Eligible Members | Beneficiaries and Trusted Verifiers must be active, linked `FamilySpace` members (`Membership.status === "ACTIVE"` with real `User` accounts). DB-level `@@unique([vaultId, userId])` prevents assigning the same person as both Beneficiary and Verifier. |
| **Q3** | Protocol & Simulation | Real multi-user MariaDB protocol where verifiers log into their own accounts to vote. Keep a separate Owner-only local Dry-Run Simulation tab that never mutates database state. |
| **Q4** | Memorial Coupling | **Separate protocol** from Digital Memorial — Death Vault and Digital Memorial maintain independent verifiers and release/publish workflows. |
| **Q5** | Secrets & File Storage | Hash PIN (`scrypt` + random salt) and Access Key (`sha256` + last-4 hint; raw key shown once on create/rotate). Store PDF/image attachments (`<= 8 MiB`, magic-byte validated) **outside `public/`** in `storage/vault-attachments/` (gitignored) and stream through an authenticated API route. |
| **Q6** | Reviewer Role | No separate Reviewer role. Release requires `>= 2` independent active `TRUSTED_VERIFIER` confirmations (`verifierUserId !== reporterUserId`) + `coolingDays` elapsed + not `FROZEN`/disputed. |
| **Q7** | Design Scope | Complete **Death Vault + Beneficiary Access** schema & APIs first; design Digital Memorial schema separately afterward. |
| **Q8** | AI Biography (Phase D) | Deterministic offline bilingual (`en`/`bn`) Biography Builder driven by `allowAi: true` and `visibility: MEMORIAL` items (no paid external LLM API required). |
| **Q9** | Access Key Requirement | Optional `requireAccessKey` toggle on `DeathVault` (default `false`). When `true`, each accepted Beneficiary must verify the `FT-VAULT-...` key once (`accessKeyVerifiedAt` recorded on `VaultRoleAssignment`). |
| **Q10** | Heartbeat Check-in | When overdue (`now > lastCheckInAt + heartbeatDays`), trigger an in-app `Notification` warning to the Owner and a check-in alert to Trusted Verifiers (deduplicated via `heartbeatAlertSentAt`). **Never auto-releases.** |
| **Q11** | Departing / Revoked Members | If a Beneficiary or Trusted Verifier becomes `LEFT` or `REVOKED` in `FamilySpace`, their Vault voting and read privileges deactivate immediately and the Owner sees a Readiness warning if `< 2` active verifiers remain. |
| **Q12** | Encryption at Rest | Encrypt `VaultItem.note` with Node built-in `node:crypto` **AES-256-GCM** (`noteCiphertext`, `noteIv`, `noteAuthTag`) using server env `VAULT_ENCRYPTION_KEY`. No plaintext sensitive notes in MariaDB or SQL dumps. |
| **Q13** | `MANUAL` Release Rule | Living Owner may release a `MANUAL` item immediately at any time (`manualReleasedAt`). After passing (`RELEASED`), `MANUAL` items require an explicit **2nd quorum** (`>= 2` active `TRUSTED_VERIFIER` approvals via `VaultManualReleaseVote`). |
| **Q14** | False Report Protection | Any active `FamilySpace` member (`!== ownerUserId`) may submit a passing report with optional evidence/note. Immediately triggers a high-priority alert to the Owner so a living owner can 1-click Freeze/Dispute. After a disputed/false report, a DB-backed cooldown (`VaultReportCooldown`) prevents repeat spam from that reporter. |
| **Q15** | Multi-Space Users | When creating a vault, the Owner picks **1 active `FamilySpace`** (`spaceId`). All Beneficiaries and Trusted Verifiers must come strictly from that single `spaceId` to keep privacy and authorization boundaries clean. |
| **Q16** | PIN Lock & Recovery | Optional 4–6 digit PIN with **5-attempt lockout** (`pinFailedAttempts`, `pinLockedUntil`). A logged-in Owner can reset a forgotten PIN by verifying either their Better Auth account password **or** their `FT-VAULT-...` Access Key (`POST /api/death-vault/reset-pin`). |
| **Q17** | Post-Release Immutability | Once `RELEASED`, items and attachments are strictly **Read-Only** for Beneficiaries. Only the Owner logging in and triggering Dispute ("I am alive") immediately revokes Beneficiary access and moves the vault to `FROZEN` → `ACTIVE`. |
| **Q18** | `DATE` Rule Semantics | `DATE`-rule items unlock **strictly after** `RELEASED` **AND** `now >= releaseDate`. They never auto-release while the Owner is alive (for early sharing while alive, Owner uses `MANUAL` release). |
| **Q19** | First-48-Hours Checklist | Persisted per Beneficiary in MariaDB via `triageCompletedJson` (`Json?`) on `VaultRoleAssignment`, updated via `PATCH /api/beneficiary-access/[vaultId]/triage` so progress survives reloads and devices. |
| **Q20** | Delete Vault & Switch Space | While `ACTIVE` (no active release case), Owner may permanently delete their vault (`DELETE /api/death-vault` with account password or PIN verification, cascading DB rows and removing physical files from `storage/vault-attachments/`) or switch `spaceId` (clearing previous-space role assignments safely). |
| **Q21** | `REJECTED` Verifier Votes | `REJECTED` votes are recorded in `VaultVerificationVote` and the audit log for transparency, but **do not** auto-close `VERIFYING`. Only the Owner logging in and disputing ends `VERIFYING` (or `>= 2` independent `ACCEPTED` votes advance it to `COOLING`). |
| **Q22** | Clean Onboarding | Do **not** pre-seed Death Vaults into `seed-chowdhury-family.mjs` — all real DB accounts begin cleanly at the empty "Create My Vault" onboarding screen. |
| **Q23** | Zero-Beneficiary Items | Allow saving a `VaultItem` with **0 beneficiaries** (displayed as "Unassigned / Owner-Only" with a Readiness reminder; `NEVER`-rule items require no beneficiaries). |
| **Q24** | Removal vs Decline | Removing a Beneficiary from the vault deletes only their `VaultItemRecipient` rows (keeping items intact as "Unassigned"). A Beneficiary choosing `DECLINE` keeps `acceptanceStatus = "DECLINED"` and notifies the Owner to designate a replacement. |
| **Q25** | Multiple Attachments | Support up to **5 attachments per `VaultItem`** (`1:N` relation, `<= 8 MiB` each, magic-byte validated) with individual upload and delete (`DELETE /api/death-vault/attachments/[attachmentId]`). |
| **Q26** | Cooling Completion | Use a **lazy atomic transition** inside a `Serializable` transaction during `GET /api/death-vault` and `GET /api/beneficiary-access`: when `status === "COOLING"`, `!disputedAt`, and `now >= coolingEndsAt`, atomically set `status = "RELEASED"`, set `releasedAt`, write `VaultAuditLog`, and notify eligible Beneficiaries (no external cron required). |
| **Q27** | Emergency Key Card | Provide a client-side **1-page printable "Emergency Key Card"** on Vault creation and Access Key rotation containing **only** Vault Title, `FamilySpace` name, Access Key, Trusted Verifier names, and recovery steps (never private item notes). |
| **Q28** | Edit Lock During Report | Vault item, role, and settings edits are **locked** (`409 Conflict`) while `status` is `VERIFYING` or `COOLING`. UI displays a prominent alert banner instructing a living Owner to click **"I am alive / Dispute"** first so an active report is never overlooked. |
| **Q29** | Verifier Vote Withdrawal | Active `TRUSTED_VERIFIER`s may update or withdraw their vote anytime before `RELEASED` (`VERIFYING` or `COOLING`). If withdrawing drops active `ACCEPTED` votes below `2` during `COOLING`, the server atomically reverts `COOLING -> VERIFYING`, clears `coolingStartsAt`/`coolingEndsAt`, and writes a `VaultAuditLog` entry. |
| **Q30** | Encryption Key Lifecycle | In `production`, `src/lib/vaultCrypto.js` fails closed if a valid 32-byte `VAULT_ENCRYPTION_KEY` is missing. In local development, `scripts/setup-and-run.mjs` auto-generates a random 64-hex `VAULT_ENCRYPTION_KEY` into local `.env` if absent to preserve 1-click setup. |
| **Q31** | Passing Evidence ACL | Passing evidence files (`VaultReleaseCase.evidenceStorageKey`) are served strictly via `GET /api/death-vault/protocol/evidence/[caseId]` to the **Vault Owner, the Reporter, and active Trusted Verifiers** (never to Beneficiaries or other members). When the Owner disputes/cancels a report, the physical evidence file is deleted from disk and cleared from the case. |
| **Q32** | Git Branching Workflow | Commit the completed documentation (`AGENTS.md`, `docs/*`) cleanly on `dev/amanna` first, then branch `feat/death-vault` from `main` for Phase A–C implementation. |

---

## 2. Prisma Schema Specification (10 Models, 7 Enums)

All models integrate directly with the existing `User` and `FamilySpace` models via foreign keys.

```prisma
enum VaultMemberRole {
  BENEFICIARY
  TRUSTED_VERIFIER
}

enum VaultAcceptanceStatus {
  PENDING
  ACCEPTED
  DECLINED
}

enum VaultItemCategory {
  LETTERS
  WISHES
  PROPERTY
  FINANCIAL
  DIGITAL
  INSTRUCTIONS
  MEMORIES
}

enum VaultItemPriority {
  IMMEDIATE
  ESTATE
  KEEPSAKE
}

enum VaultReleaseRule {
  VERIFIED
  DATE
  MANUAL
  NEVER
}

enum VaultProtocolStatus {
  ACTIVE
  VERIFYING
  COOLING
  RELEASED
  FROZEN
}

enum VaultVoteDecision {
  ACCEPTED
  REJECTED
}

model DeathVault {
  id                   String                @id @default(uuid()) @db.VarChar(36)
  ownerUserId          String                @unique @db.VarChar(36)
  spaceId              String                @db.VarChar(36)
  title                String                @db.VarChar(140)
  pinHash              String?               @db.VarChar(255)
  pinFailedAttempts    Int                   @default(0)
  pinLockedUntil       DateTime?
  accessKeyHash        String                @db.VarChar(128)
  accessKeyHint        String                @db.VarChar(12)
  requireAccessKey     Boolean               @default(false)
  heartbeatDays        Int                   @default(90)
  lastCheckInAt        DateTime              @default(now())
  heartbeatAlertSentAt DateTime?
  coolingDays          Int                   @default(7)
  revision             Int                   @default(0)
  createdAt            DateTime              @default(now())
  updatedAt            DateTime              @updatedAt

  owner                User                  @relation("VaultOwner", fields: [ownerUserId], references: [id], onDelete: Cascade)
  space                FamilySpace           @relation(fields: [spaceId], references: [id], onDelete: Cascade)
  roles                VaultRoleAssignment[]
  items                VaultItem[]
  releaseCase          VaultReleaseCase?
  auditLogs            VaultAuditLog[]
  reportCooldowns      VaultReportCooldown[]

  @@index([spaceId])
}

model VaultRoleAssignment {
  id                  String                @id @default(uuid()) @db.VarChar(36)
  vaultId             String                @db.VarChar(36)
  userId              String                @db.VarChar(36)
  role                VaultMemberRole
  acceptanceStatus    VaultAcceptanceStatus @default(PENDING)
  acceptedAt          DateTime?
  accessKeyVerifiedAt DateTime?
  triageCompletedJson Json?
  createdAt           DateTime              @default(now())
  updatedAt           DateTime              @updatedAt

  vault               DeathVault            @relation(fields: [vaultId], references: [id], onDelete: Cascade)
  user                User                  @relation("VaultRoleUser", fields: [userId], references: [id], onDelete: Cascade)

  // DB-level Conflict-of-Interest guard: one person cannot be both Beneficiary and Verifier
  @@unique([vaultId, userId])
  @@index([userId, role])
}

model VaultItem {
  id               String                   @id @default(uuid()) @db.VarChar(36)
  vaultId          String                   @db.VarChar(36)
  title            String                   @db.VarChar(160)
  category         VaultItemCategory
  priority         VaultItemPriority        @default(KEEPSAKE)
  noteCiphertext   String                   @db.LongText
  noteIv           String                   @db.Char(24) // 12-byte IV, lowercase hex encoded
  noteAuthTag      String                   @db.Char(32) // 16-byte GCM tag, lowercase hex encoded
  keyVersion       Int                      @default(1)  // Supports future VAULT_ENCRYPTION_KEY rotation
  releaseRule      VaultReleaseRule         @default(VERIFIED)
  releaseDate      DateTime?                @db.Date
  manualReleasedAt DateTime?
  revision         Int                      @default(0)
  createdAt        DateTime                 @default(now())
  updatedAt        DateTime                 @updatedAt

  vault            DeathVault               @relation(fields: [vaultId], references: [id], onDelete: Cascade)
  recipients       VaultItemRecipient[]
  attachments      VaultAttachment[]
  manualVotes      VaultManualReleaseVote[]

  @@index([vaultId, category])
}

model VaultItemRecipient {
  id                String    @id @default(uuid()) @db.VarChar(36)
  itemId            String    @db.VarChar(36)
  beneficiaryUserId String    @db.VarChar(36)

  item              VaultItem @relation(fields: [itemId], references: [id], onDelete: Cascade)
  beneficiary       User      @relation("VaultItemBeneficiary", fields: [beneficiaryUserId], references: [id], onDelete: Cascade)

  @@unique([itemId, beneficiaryUserId])
  @@index([beneficiaryUserId])
}

model VaultAttachment {
  id           String    @id @default(uuid()) @db.VarChar(36)
  itemId       String    @db.VarChar(36)
  originalName String    @db.VarChar(200)
  mimeType     String    @db.VarChar(64)
  sizeBytes    Int
  storageKey   String    @unique @db.VarChar(120)
  sha256       String    @db.Char(64)
  createdAt    DateTime  @default(now())

  item         VaultItem @relation(fields: [itemId], references: [id], onDelete: Cascade)

  // Q25: Max 5 attachments per VaultItem enforced in server transaction
  @@index([itemId])
}

model VaultReleaseCase {
  id                 String                  @id @default(uuid()) @db.VarChar(36)
  vaultId            String                  @unique @db.VarChar(36)
  status             VaultProtocolStatus     @default(ACTIVE)
  reporterUserId     String?                 @db.VarChar(36)
  evidenceName       String?                 @db.VarChar(200)
  evidenceStorageKey String?                 @db.VarChar(120)
  reportedAt         DateTime?
  expiresAt          DateTime? // 30-day expiry for unverified VERIFYING reports
  coolingStartsAt    DateTime?
  coolingEndsAt      DateTime?
  releasedAt         DateTime?
  disputedAt         DateTime?
  disputeReason      String?                 @db.VarChar(300)
  revision           Int                     @default(0)
  updatedAt          DateTime                @updatedAt

  vault              DeathVault              @relation(fields: [vaultId], references: [id], onDelete: Cascade)
  reporter           User?                   @relation("VaultReporter", fields: [reporterUserId], references: [id], onDelete: SetNull)
  votes              VaultVerificationVote[]
}

model VaultVerificationVote {
  id             String            @id @default(uuid()) @db.VarChar(36)
  releaseCaseId  String            @db.VarChar(36)
  verifierUserId String            @db.VarChar(36)
  decision       VaultVoteDecision
  note           String?           @db.VarChar(300)
  votedAt        DateTime          @default(now())

  releaseCase    VaultReleaseCase  @relation(fields: [releaseCaseId], references: [id], onDelete: Cascade)
  verifier       User              @relation("VaultVerifierVoter", fields: [verifierUserId], references: [id], onDelete: Cascade)

  @@unique([releaseCaseId, verifierUserId])
}

model VaultManualReleaseVote {
  id             String    @id @default(uuid()) @db.VarChar(36)
  itemId         String    @db.VarChar(36)
  verifierUserId String    @db.VarChar(36)
  votedAt        DateTime  @default(now())

  item           VaultItem @relation(fields: [itemId], references: [id], onDelete: Cascade)
  verifier       User      @relation("VaultManualReleaseVoter", fields: [verifierUserId], references: [id], onDelete: Cascade)

  // Q13: Second quorum (>= 2 independent Trusted Verifiers) for MANUAL items after passing
  @@unique([itemId, verifierUserId])
}

model VaultReportCooldown {
  id             String     @id @default(uuid()) @db.VarChar(36)
  vaultId        String     @db.VarChar(36)
  reporterUserId String     @db.VarChar(36)
  cooldownUntil  DateTime
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  vault          DeathVault @relation(fields: [vaultId], references: [id], onDelete: Cascade)
  reporter       User       @relation("VaultReportCooldownUser", fields: [reporterUserId], references: [id], onDelete: Cascade)

  // Q14: Prevents repeat passing-report spam after a disputed/false report
  @@unique([vaultId, reporterUserId])
}

model VaultAuditLog {
  id          String     @id @default(uuid()) @db.VarChar(36)
  vaultId     String     @db.VarChar(36)
  actorUserId String?    @db.VarChar(36)
  actionKey   String     @db.VarChar(80)
  detail      Json?
  createdAt   DateTime   @default(now())

  vault       DeathVault @relation(fields: [vaultId], references: [id], onDelete: Cascade)
  actor       User?      @relation("VaultAuditActor", fields: [actorUserId], references: [id], onDelete: SetNull)

  @@index([vaultId, createdAt])
}
```

> Back-relations to add on existing models when implementing:
> - `User`: `deathVault DeathVault?`, `vaultRoles VaultRoleAssignment[]`, `vaultItemRecipients VaultItemRecipient[]`, `vaultReports VaultReleaseCase[]`, `vaultVotes VaultVerificationVote[]`, `vaultManualVotes VaultManualReleaseVote[]`, `vaultReportCooldowns VaultReportCooldown[]`, `vaultAuditLogs VaultAuditLog[]`
> - `FamilySpace`: `deathVaults DeathVault[]`

---

## 3. REST API Contract (18 Route Files / 22 Operations)

*(Note: JSON routes use `protectedJson()` from `src/lib/protectedApi.js`. Binary streaming routes `attachments/[attachmentId]` and `protocol/evidence/[caseId]` and cookie-setting routes `verify-pin` and `lock` use `getCurrentUserId()` directly so they can set `HttpOnly` cookies, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, no-store`.)*

| Area | Endpoint | Authorization | Purpose |
|---|---|---|---|
| **Vault Core** | `GET /api/death-vault` | Authenticated User | Returns caller's vault metadata, role assignments, release case (running lazy atomic `COOLING -> RELEASED` transition per Q26), audit log, active `FamilySpace` member candidates (replacing `VAULT_PEOPLE`), and heartbeat warning state. If `pinHash != null` and the signed 15-min `HttpOnly` `vault_unlocked` cookie is missing/expired, returns `{ locked: true }` with **zero decrypted notes** |
| **Vault Core** | `POST /api/death-vault` | Authenticated User | Creates the caller's private vault linked to an active `FamilySpace`; returns raw `accessKey` **once** (stores only `accessKeyHash` + `accessKeyHint`) |
| **Vault Core** | `PATCH /api/death-vault` | Vault Owner | Updates `title`, `heartbeatDays`, `coolingDays`, `requireAccessKey`, switches `spaceId` when `status === "ACTIVE"` (clearing old-space roles — Q20), performs heartbeat check-in (resets `lastCheckInAt` & `heartbeatAlertSentAt`), sets/updates PIN, or rotates Access Key (`409` edit-lock on settings/space changes during `VERIFYING`/`COOLING` — Q28) |
| **Vault Core** | `DELETE /api/death-vault` | Vault Owner | Permanently deletes vault while `ACTIVE` after account password or PIN verification; cascades DB rows and deletes physical files from `storage/vault-attachments/` (Q20) |
| **Vault Lock** | `POST /api/death-vault/verify-pin` | Vault Owner | Verifies optional 4–6 digit PIN against `pinHash` (`scrypt`) with 5-attempt lockout (`pinFailedAttempts`, `pinLockedUntil` — Q16); on success sets a signed 15-minute `HttpOnly; SameSite=Lax; Path=/; Max-Age=900` cookie (`vault_unlocked`, with `Secure` set strictly when `NODE_ENV === "production"` so `http://localhost:3000` works in dev); never exposes hash or plaintext PIN |
| **Vault Lock** | `POST /api/death-vault/lock` | Vault Owner | Immediately clears the `HttpOnly` `vault_unlocked` cookie so locking persists across reloads and DevTools |
| **Vault Lock** | `POST /api/death-vault/reset-pin` | Vault Owner | Resets a forgotten PIN after verifying either the caller's Better Auth account password **or** `FT-VAULT-...` Access Key (Q16) |
| **Roles** | `PUT /api/death-vault/roles` | Vault Owner | Sets `BENEFICIARY` / `TRUSTED_VERIFIER` assignments from active `FamilySpace` members with conflict-of-interest validation (`409` edit-lock during `VERIFYING`/`COOLING` — Q28) |
| **Items** | `POST /api/death-vault/items` | Vault Owner | Encrypts `note` (AES-256-GCM) and saves item + recipients (`409` edit-lock during `VERIFYING`/`COOLING` — Q28) |
| **Items** | `PATCH` / `DELETE /api/death-vault/items/[itemId]` | Vault Owner | Updates metadata/recipients/re-encrypted note or deletes item and cleans up attachment files (`409` edit-lock during `VERIFYING`/`COOLING` — Q28) |
| **Manual Release** | `POST /api/death-vault/items/[itemId]/manual-release` | Vault Owner OR Active `TRUSTED_VERIFIER` | Owner releases immediately while alive; after `RELEASED`, records a `VaultManualReleaseVote` and sets `manualReleasedAt` once `>= 2` active verifiers approve |
| **Attachments** | `POST /api/death-vault/items/[itemId]/attachment` | Vault Owner | Uploads PDF/PNG/JPEG/WEBP (`<= 8 MiB`, magic-byte verified, max **5 files per item** per Q25) to `storage/vault-attachments/` with SHA-256 digest |
| **Attachments** | `GET` / `DELETE /api/death-vault/attachments/[attachmentId]` | `GET`: Owner OR Eligible Released Beneficiary; `DELETE`: Owner | `GET` streams file with `Content-Disposition: attachment` and `Cache-Control: private, no-store` after passing all release checks; `DELETE` removes the DB row and physical file from disk (Q25) |
| **Protocol** | `POST /api/death-vault/protocol/report` | Active `FamilySpace` Member (`!== ownerUserId`) | Accepts `multipart/form-data` containing passing report + optional evidence file (`<= 8 MiB`, magic-byte validated) atomically in one request (`ACTIVE -> VERIFYING`, sets `expiresAt = now + 30 days`); checks `VaultReportCooldown` (Q14) and immediately sends a high-priority alert to the Owner and Trusted Verifiers |
| **Protocol** | `POST /api/death-vault/protocol/verify` | Active Independent `TRUSTED_VERIFIER` (`!== reporterUserId`) | Records, updates, or withdraws `ACCEPTED` / `REJECTED` vote during `VERIFYING` or `COOLING` (`REJECTED` votes are recorded without auto-closing `VERIFYING` — Q21). At `>= 2` active `ACCEPTED` votes transitions `VERIFYING -> COOLING`; withdrawing below `2` during `COOLING` reverts `COOLING -> VERIFYING` and clears cooling timestamps (Q29) |
| **Protocol** | `GET /api/death-vault/protocol/evidence/[caseId]` | Owner, Reporter, or Active `TRUSTED_VERIFIER` | Streams passing report evidence file with `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`; denied to Beneficiaries and other FamilySpace members (Q31) |
| **Protocol** | `POST /api/death-vault/protocol/dispute` | Vault Owner | Freezes (`FROZEN`) or clears dispute back to `ACTIVE` at any time (even after `RELEASED`, immediately revoking Beneficiary access — Q17). Clearing a dispute deletes all stale `VaultVerificationVote` rows and resets `reporterUserId`, `reportedAt`, `coolingStartsAt`, `coolingEndsAt`, `releasedAt`, `evidenceName`, and `evidenceStorageKey` so old votes can never prematurely trigger a future release (history stays in `VaultAuditLog`); deletes any physical evidence file from disk after DB commit (Q31) and sets `VaultReportCooldown` for `reporterUserId` (Q14) |
| **Beneficiary** | `GET /api/beneficiary-access` | Authenticated User | Lists all vaults where caller holds an active `FamilySpace` membership and is assigned as `BENEFICIARY` or `TRUSTED_VERIFIER` (running lazy atomic `COOLING -> RELEASED` transition per Q26); decrypts item notes **only** when released & eligible (strictly Read-Only for Beneficiaries — Q17) |
| **Beneficiary** | `PATCH /api/beneficiary-access/[vaultId]/acceptance` | Assigned Active Beneficiary | Records `ACCEPTED` / `DECLINED` response (`DECLINED` notifies Owner to pick a replacement — Q24) |
| **Beneficiary** | `POST /api/beneficiary-access/[vaultId]/unlock-key` | Assigned Active Beneficiary | Verifies `FT-VAULT-...` key when `requireAccessKey === true` and sets `accessKeyVerifiedAt` |
| **Beneficiary** | `PATCH /api/beneficiary-access/[vaultId]/triage` | Assigned Active Beneficiary | Persists the Beneficiary's First-48-Hours checklist (`triageCompletedJson` — Q19) |

*(Grouped by resource, 18 route files cover all 22 HTTP operations above.)*

---

## 4. Core Security & Privacy Invariants

1. **No Plaintext Secrets:** `pinHash` (`scrypt`), `accessKeyHash` (`sha256`), and AES-256-GCM keys are never returned to clients. `accessKey` is returned exactly once on creation or rotation.
2. **Strict Server Release Gating:** A Beneficiary receives **only counts/stage metadata** (never `note` or attachment URL) unless ALL hold simultaneously:
   - Caller is currently `ACTIVE` in `vault.spaceId` (`Membership.status === "ACTIVE"` — Q11).
   - `role.acceptanceStatus === "ACCEPTED"`.
   - `!vault.requireAccessKey || role.accessKeyVerifiedAt !== null` (Q9).
   - Either `item.manualReleasedAt !== null` OR (`stage === "RELEASED"` AND `!disputed` AND `item.releaseRule !== "NEVER"` AND (`item.releaseRule !== "DATE" || now >= item.releaseDate`) AND (`item.releaseRule !== "MANUAL" || item.manualReleasedAt !== null`)). *(Note: `DATE` items never auto-release before `stage === "RELEASED"` — Q18.)*
3. **PIN Lockout & Safe Recovery (Q16):** Optional 4–6 digit PIN locks temporarily after 5 failed attempts (`pinFailedAttempts`, `pinLockedUntil`). Logged-in Owners recover a forgotten PIN only by verifying their account password or Access Key.
4. **Notification Hygiene:** In-app notifications for heartbeat overdue, passing reports, or role invitations never contain document titles, financial details, notes, or legacy secrets (per `AGENTS.md`).
5. **Conflict-of-Interest, Independence & Cooldown:** Database constraints (`@@unique([vaultId, userId])`) and transaction checks enforce that a Beneficiary cannot vote as Verifier, and the reporter cannot vote toward quorum. `REJECTED` votes remain logged without auto-closing `VERIFYING` (Q21); only Owner dispute ends `VERIFYING` or revokes `RELEASED` access (Q17), applying `VaultReportCooldown` to curb repeat false reports (Q14).
6. **Safe Dry-Run Preview:** `VaultSimulationTab.jsx` runs strictly in client memory for the Owner and never calls mutation APIs.
7. **Repository Hygiene & Clean Onboarding:** `storage/vault-attachments/` must be added to `.gitignore`, and `VAULT_ENCRYPTION_KEY` must be documented as an empty placeholder in `.env.example` (never committed with a real secret). Do **not** pre-seed vaults into `seed-chowdhury-family.mjs` (Q22).
8. **Attachment Cap & Safe Key Card:** Server transactions enforce a maximum of **5 attachments per `VaultItem`** (Q25). The printable Emergency Key Card (Q27) renders strictly in the client at creation/rotation time and must **never** include decrypted item notes or sensitive document titles.
9. **Active-Report Edit Lock, Vote Withdrawal & Evidence ACL:** While `status` is `VERIFYING` or `COOLING`, item/role/settings edits return `409 Conflict` until a living Owner disputes (Q28). Verifiers may withdraw/change votes prior to `RELEASED`, automatically reverting `COOLING -> VERIFYING` if active `ACCEPTED` votes drop below `2` (Q29). Passing evidence files are accessible **only** to Owner, Reporter, and active Trusted Verifiers, and are deleted from disk when disputed/cancelled (Q31).
10. **Fail-Closed Encryption Key & Backup Warning (Q30):** In `production`, `src/lib/vaultCrypto.js` refuses to run without a valid 32-byte `VAULT_ENCRYPTION_KEY`. Local development preserves 1-click setup by auto-generating a random key into local `.env` via `scripts/setup-and-run.mjs` only when missing — it must **never** overwrite an existing key and must print a clear backup warning (losing the key makes existing AES-256-GCM notes permanently unreadable).
11. **Server-Side PIN Lock Cookie:** When `pinHash` is set on a vault, decrypted notes are **never** transmitted over the network until `POST /api/death-vault/verify-pin` issues a valid signed 15-minute `HttpOnly; SameSite=Lax; Path=/; Max-Age=900` `vault_unlocked` cookie (with `Secure` strictly when `NODE_ENV === "production"` so local `http://localhost:3000` dev works). `POST /api/death-vault/lock` clears it immediately.
12. **Stale Vote Cleanup on Dispute Reset (`FROZEN -> ACTIVE`):** Clearing a dispute deletes all prior `VaultVerificationVote` rows and resets case timestamps/evidence pointers so old votes can never prematurely trigger a future release; full immutable history remains in `VaultAuditLog`.
13. **Atomic Disk Cleanup (No Orphan Files / No Premature Deletion):** On upload, delete the newly written file in `catch` if the DB transaction rolls back. On item/vault delete or dispute reset, commit the DB deletion **first** and unlink physical files afterward (ignoring `ENOENT`).
14. **Departing Member & Departing Vault Owner (`closeVaultMemberAccess`):** Export `closeVaultMemberAccess(tx, spaceId, userId)` from `@/features/death-vault/server` and call it inside `closeDepartingMemberWork` (`src/features/family-management/server/invitations.js`). If a non-owner Vault Owner leaves or is revoked from their vault's `spaceId`, do **not** delete their private vault — flag `spaceAccessLost: true` in the response, keep their own items readable to them, deactivate old-space roles, and prompt them to switch `spaceId`.
15. **Privacy-Safe Notification Kinds (`<= 40` chars):** Register exact kinds in Notification UI + `messages/en.json` + `messages/bn.json` with generic non-sensitive copy: `VAULT_ROLE_ASSIGNED`, `VAULT_ROLE_DECLINED`, `VAULT_HEARTBEAT_WARNING`, `VAULT_PASSING_REPORTED`, and `VAULT_RELEASED`.
16. **30-Day Unverified Report Auto-Expiry (Deadlock Guard):** Because `REJECTED` votes do not auto-close `VERIFYING` (Q21), any `VERIFYING` case sets `expiresAt = reportedAt + 30 days`. During `GET /api/death-vault` and `GET /api/beneficiary-access`, a lazy atomic `Serializable` transaction checks `status === "VERIFYING" && now >= expiresAt`: if expired without `>= 2` active `ACCEPTED` votes, it resets the case to `ACTIVE`, clears stale `VaultVerificationVote` rows and timestamps, deletes any physical evidence file after DB commit, and records `audit.reportExpired` in `VaultAuditLog`.
17. **Multipart Size Testing:** Phase B verification must explicitly test `8 MiB` `multipart/form-data` boundary enforcement (accepting valid files `<= 8 MiB`, rejecting oversized or spoofed magic-byte files with `400`).

---

## 5. Phased Implementation Roadmap

- **Phase 0 — Git Prep (Q32):** Commit the completed documentation (`AGENTS.md`, `docs/*`) cleanly on `dev/amanna`, then branch `feat/death-vault` from `main` before starting implementation.
- **Phase A — Schema, Crypto & Hygiene:** Add the **10 models + 7 enums** and back-relations to `prisma/schema.prisma`, create & apply Prisma migration, add `src/lib/vaultCrypto.js` (`scrypt`, `sha256`, AES-256-GCM encrypt/decrypt, fail-closed in production per Q30), update `scripts/setup-and-run.mjs` to auto-generate local dev `VAULT_ENCRYPTION_KEY` when missing (Q30), add `storage/vault-attachments/` to `.gitignore`, and add `VAULT_ENCRYPTION_KEY` placeholder to `.env.example`.
- **Phase B — Domain, Server Services & APIs:** Add pure rules (`src/features/death-vault/domain/`), `server-only` services (`src/features/death-vault/server/`), all **18 route files** under `/api/death-vault/**` and `/api/beneficiary-access/**` (including server-side PIN cookie lock/unlock, `multipart/form-data` report upload, evidence ACL + atomic disk cleanup, edit-lock per Q28, vote withdrawal pullback per Q29, and stale-vote reset on dispute), hook `closeVaultMemberAccess` into `closeDepartingMemberWork` in `src/features/family-management/server/invitations.js` (Q11 & departing Vault Owner handling), register the 5 privacy-safe `Notification.kind` values, and add `scripts/verify-death-vault.cjs`.
- **Phase C — UI Wiring (Preserve Modern Heirloom Design):** Connect `DeathVaultPage.jsx`, `BeneficiaryAccessPage.jsx`, and dialogs to real MariaDB APIs using real `FamilySpace` members (replacing `VAULT_PEOPLE`, starting cleanly at "Create My Vault" per Q22), wire 0-beneficiary items (Q23), multi-attachment upload/delete up to 5 files (Q25), Printable Emergency Key Card (Q27), PIN lockout/recovery + Delete Vault + Switch Space + persistent triage checklist, add `en`/`bn` keys to `messages/en.json` and `messages/bn.json`, keep safe local Dry-Run preview, and run `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm run db:verify`.
- **Phase D — Digital Memorial (Separate Design):** Design independent Prisma models for `MemorialArchiveItem`, `MemorialConsent`, `MemorialVerifier`, and `MemorialTribute`, using the deterministic offline bilingual Biography Builder (`en`/`bn`).
