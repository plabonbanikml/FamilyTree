# Backend and API status

The repository contains Better Auth, protected Next.js API routes, Prisma, and MariaDB/MySQL models. Migration `20261224184819_add_self_hosted_auth_webrtc_and_photo_id` added self-hosted local TOTP/recovery codes (`UserTotp`, `UserRecoveryCode`), WebRTC signaling (`RtcRoomPeer`, `RtcSignal`), and local photo reference enrollment (`EmergencyBridgeCard.photoReferenceStorageKey`). See [API_DB_INTEGRATION.md](API_DB_INTEGRATION.md) and [SELF_HOSTED_INFRASTRUCTURE.md](SELF_HOSTED_INFRASTRUCTURE.md).

## UI-connected API paths

| Area | UI-connected routes/actions | Current limit |
|---|---|---|
| Authentication | Self-hosted Better Auth email/password + local RFC 6238 TOTP & single-use recovery codes (`/api/auth/local/{login,security,reset-password}`) | Zero SMTP/SMS providers; users must store recovery codes offline |
| Dashboard and notifications | `GET /api/dashboard/overview`; notification list, mark-read, read-all (includes `EMERGENCY_ALERT_CREATED`, `EMERGENCY_BRIDGE_ALERT`, `ROOM_CALL_STARTED`) | Reading a notification does not complete its underlying task |
| Family Tree | Full DB-backed workflow: space/tree reads (`limit=2000` preview + `totalPeople`/`hasMorePeople`), person add/edit, relationship proposal/review, draft publish, person claim/review, duplicate check/merge/undo, latest 50 `auditEvents`, full server GEDCOM export & validated batch import. See [FAMILY_TREE.md](FAMILY_TREE.md). | Server-side search and branch endpoints are not yet called by the UI; interactive preview is capped at 2,000 published members |
| Family Management | DB space create, invite-code accept, membership list/activate/leave, owner invitation list/create/revoke, and admin/owner join request approve/decline/revoke; departing-member lifecycle now also calls `closeVaultMemberAccess` and `closeMemorialMemberAccess` | Ownership transfer (`POST .../ownership`) and incoming invite listing (`GET /api/family-invitations`) are not yet wired to UI |
| Social feed and friends | Feed read/post/edit/delete/reactions/comments/share; friend list, request (with reverse-request auto-accept / `409` duplicate guard), accept, decline, remove | Some post visibility reconciliation remains |
| Messaging and rooms | Thread/room lists, room create, message send, keepsake toggle, contacts, edit/delete, read sync, group create, self-hosted WebRTC signaling (`/api/messages/rooms/[roomId]/call`) | Cross-network calls require deploying `infra/coturn` |
| Events | List, create, full edit (`2 MB` payload limit), delete, duplicate (returns serialized `event`), wishes (`targetName`/`recipientName`), and full workspace actions | Full multi-user edit permission tightening can be expanded later |
| Emergency Feed | List, create (emits atomic `EMERGENCY_ALERT_CREATED` in-app notifications), resolve/cancel, tasks, shifts, updates, comments, coordinators | In-app notifications only (no external carrier SMS) |
| Emergency Bridge | Card read/create, update, token rotation, public card read, truthful self-hosted alert dispatch (`EmergencyBridgeLog` + `EMERGENCY_BRIDGE_ALERT` in-app + optional `EmergencyAlert`, `geo:` URI), loopback-only local Python photo-ID (`/api/emergency-bridge/photo-enroll`, `/api/emergency-bridge/photo-identify`) | External SMS/automated voice calls disabled; manual `tel:` dialer links only |
| Family Care | List, task/access/prescription writes, task update/cancel calls | Some permission and field mappings need review |
| Profile and settings | Own profile read/edit, image read/upload, account export, preference read/save | Some secondary settings controls remain local-only |

## Backend APIs ready & awaiting Phase 2 UI wiring

| Area | Implemented API routes (MariaDB + Prisma verified) | UI status |
|---|---|---|
| Death Vault (`14` routes) | `GET/POST/PATCH/DELETE /api/death-vault`, `verify-pin`, `lock`, `reset-pin`, `roles`, `items`, `items/[itemId]`, `items/[itemId]/manual-release`, `items/[itemId]/attachment`, `attachments/[attachmentId]`, `protocol/report`, `protocol/verify`, `protocol/dispute`, `protocol/evidence/[caseId]` | **Live UI connected & E2E verified** (AES-256-GCM notes, server `scrypt` PIN cookie, `sha256` access key, outside-`public/` file storage; Dry-Run tab remains local-only) |
| Beneficiary Access (`4` routes) | `GET /api/beneficiary-access`, `acceptance`, `unlock-key`, `triage` | **Live UI connected & E2E verified** |
| Digital Memorial (`11` routes) | `GET/POST/PATCH/DELETE /api/memorial`, `entries`, `entries/[entryId]`, `verifiers`, `reports`, `reports/vote`, `reports/dispute`, `public/[profileId]`, `candle`, `tributes`, `tributes/[tributeId]` | **Live UI connected & E2E verified** (media upload & Q&A endpoints planned separately; Dry-Run Simulator remains local-only) |
| Family / misc | `GET /api/family-invitations`, `POST /api/family-spaces/[spaceId]/ownership`, `GET /api/family-spaces/[spaceId]/people/search`, `GET /api/family-spaces/[spaceId]/branches`, `GET /api/events/wishes`, `GET /api/profile/connections` | Server routes implemented |

Use `src/app/api/` and the owning feature's `server/` code for exact contracts. See [API_DB_INTEGRATION.md](API_DB_INTEGRATION.md) for schema tables, constraints, security rules, and verification commands.
