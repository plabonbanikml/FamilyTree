# Digital Memorial — Design Specification (M1–M8)

Status: **UI/UX Redesign Complete (Step 1) — Awaiting Step 2 (API) & Step 3 (Prisma/MariaDB)**  
Scope: Living owner's private Life Archive → Verified Passing → Read-Only Family Memorial. Completely independent of Death Vault.

## Locked Product Decisions (M1–M8)

| ID | Rule | Decision |
| --- | --- | --- |
| **M1** | Scope | Only living users build their own private Life Archive. A Memorial publishes ONLY after verified passing (`>= 2` independent active Trusted Verifiers + cooling-off elapsed + not frozen). Zero demo memorials or seeded entries. |
| **M2** | Strict Opt-In Privacy | New archive entries default to `visibility: "private"` and `allowAi: false`. Profile toggles (`publishMemorial`, `autoPostToFamily`, `allowAiCompanion`) default to `false` (OFF). |
| **M3** | Grounded AI Only | AI Life Story & Memory Companion generate biographies and cited answers strictly from AI-consented entries—never impersonating the deceased in first-person chat. |
| **M4** | Independent Protocol | Each user links their Memorial archive to **1 active `FamilySpace`** and appoints `>= 2` active linked members from that space (excluding self) as Trusted Verifiers. Works without Death Vault. |
| **M5** | Candles & Tributes | Published memorial allows **1 candle per authenticated user** and Tribute Wall posts (logged-in author auto-filled). Authors can delete their own tribute; Trusted Verifiers and Space Admins can moderate/delete tributes. |
| **M6** | Immutable Archive | After `PUBLISHED`, the owner's Life Archive is 100% read-only. Family members contribute only via Candles and the Tribute Wall. |
| **M7** | Cooling-Off & Freeze | After `>= 2` independent Trusted Verifiers confirm a passing report, a mandatory `7 / 14 / 30`-day cooling-off window runs. A living owner sees a prominent red alert banner and can click **"I am alive / Freeze"** anytime to halt publication. Edits lock during `VERIFYING` / `COOLING`. |
| **M8** | Media & Profile Limits | Up to **3 images OR 1 video** per archive entry (`<= 8 MiB` each). Owner configures display name, profile portrait, epitaph, and farewell headline. |

## Planned Prisma Models (Step 3 — Not Applied Yet)

1. `MemorialProfile` — 1-to-1 per `User` (`spaceId`, `displayName`, `portraitUrl`, `epitaph`, `farewellHeadline`, `publishMemorial`, `autoPostToFamily`, `allowAiCompanion`, `audience`, `coolingDays`, `stage`, `publishedAt`).
2. `MemorialEntry` — Life archive items (`profileId`, `category`, `title`, `year`, `summary`, `visibility`, `allowAi`, `mediaMode`, `sortOrder`, `createdAt`, `updatedAt`).
3. `MemorialMedia` — Attached images/video (`entryId`, `kind`, `fileName`, `mimeType`, `sizeBytes`, `storageKey`).
4. `MemorialVerifier` — Appointed independent Trusted Verifiers (`profileId`, `userId`, `status`, `appointedAt`).
5. `MemorialPassingReport` — Passing report with evidence metadata & 30-day `expiresAt` (`profileId`, `reporterId`, `evidenceKey`, `evidenceName`, `status`, `reportedAt`, `expiresAt`, `coolingEndsAt`, `disputedAt`).
6. `MemorialVerificationVote` — Verifier vote (`reportId`, `verifierId`, `decision`, `votedAt`).
7. `MemorialCandle` — Unique per `(profileId, userId)`.
8. `MemorialTribute` — Family tribute wall entries (`profileId`, `authorId`, `relationLabel`, `message`, `hiddenAt`, `hiddenById`, `createdAt`).
9. `MemorialAuditEvent` — Immutable security/activity log (`profileId`, `actorId`, `actionKey`, `createdAt`).

## Planned API Routes (Step 2 — Not Implemented Yet)

- `GET/POST/PATCH/DELETE /api/memorial` — Profile read/create/update/delete (active stage only)
- `GET/POST /api/memorial/entries` & `PATCH/DELETE /api/memorial/entries/[entryId]`
- `POST /api/memorial/entries/[entryId]/media` & `GET/DELETE /api/memorial/media/[mediaId]`
- `PUT /api/memorial/verifiers` — Appoint/remove real linked `FamilySpace` verifiers
- `GET/POST /api/memorial/reports` — member-scoped report targets and reporter/assigned-verifier cases; report submission stores only an optional evidence label, not an uploaded file.
- `POST /api/memorial/reports/vote` & `POST /api/memorial/reports/dispute`
- `GET /api/memorial/public/[profileId]` — Audience-enforced published memorial view
- `POST /api/memorial/public/[profileId]/candle` — Toggle/record 1 candle per user
- `POST /api/memorial/public/[profileId]/tributes` & `DELETE .../tributes/[tributeId]`
- `POST /api/memorial/public/[profileId]/ask` — Grounded cited Q&A endpoint
