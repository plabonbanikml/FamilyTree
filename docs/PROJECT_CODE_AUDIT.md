# Project Code Audit

**Audit date:** 2026-12-25  
**Scope:** Source-file inventory, API route-to-client wiring checks, selected feature workflows, configuration, and existing verification scripts. This is a targeted integration audit, not a line-by-line certification of every workflow.

## Summary

- Inventoried **452 files under `src/`**, including **97 API route files**.
- Found **no zero-byte source files**.
- The three shortest source files checked are intentional entry points/re-exports, not evidence of unused code:
  - `src/features/auth/authClient.js` creates the Better Auth client.
  - `src/features/death-vault/hooks/useVaultFamilyMembers.js` aliases the shared family-space hook.
  - `src/features/social-feed/components/VerifiedBadge.jsx` re-exports the shared badge.
- Most feature API families have frontend callers. A literal-reference scan is only a screening tool: dynamic routes, image URLs, Better Auth's catch-all handler, and external clients can be missed. Do not delete an API just because the scan finds no literal caller.
- `npm run lint` **passed** during this audit. No live provider, clean Linux migration replay, or full multi-user feature suite was run.

## Findings to fix or decide

| Priority | Finding | Evidence / impact | Recommended next action |
|---|---|---|---|
| **P1 — Memorial report/vote service verification remains pending** | The Memorial UI now calls the authenticated report and vote endpoints, and server-side consent, membership, and verifier-quorum checks remain authoritative. The new workflow has policy tests, but no live database or multi-user service test has been run. | `src/features/memorial/components/MemorialProtocolInbox.jsx`; `src/app/api/memorial/reports/route.js`; `src/app/api/memorial/reports/vote/route.js`; `src/features/memorial/server/protocol.js`. | Verify report, accept/reject/withdraw, consent revocation, role removal, quorum loss, and refresh behavior against an isolated test database. Do not run these writes against the developer database. |
| **P1 — Production deployment remains intentionally blocked** | The application route group returns 404 outside development. This prevents public access; it is a safety gate, not an accidental blank page. | `src/app/[locale]/(application)/layout.js` checks `NODE_ENV` and calls `notFound()`. | Keep the gate until the authorization/privacy audit and release checks below pass. Do not remove it as part of this audit. |
| **P1 — Linux migration replay is not certified** | The infrastructure guide documents mixed-case table references that Windows XAMPP can mask when `lower_case_table_names=1`. A Windows-local successful migration does not establish clean Linux deployment safety. | `docs/SELF_HOSTED_INFRASTRUCTURE.md`, known limitations. | Replay all migrations against a disposable, production-like Linux MySQL/MariaDB instance and fix any case-sensitive failures before production deployment. Do not test by resetting production data. |
| **P1 — Face identification depends on an optional local service/model** | The photo-identify API is wired to a loopback InsightFace service and fails closed with 503 if that service/model is unavailable. This is not a hosted provider integration or a verified production deployment. The documented pretrained model has a non-commercial research license notice. | `src/app/api/emergency-bridge/photo-identify/route.js`; `src/features/emergency-bridge/server/localPhotoId.js`; `docs/LOCAL_FACE_RECOGNITION.md`. | Verify the approved model/service, licensing, secure operations, synthetic match/non-match cases, and failure states for the intended deployment. If commercial use is planned, resolve model licensing first. |
| **P1 — External email/SMS/voice delivery is absent by design** | SMTP/email verification and Twilio delivery were removed for self-hosted operation. Signup does not require email verification; Emergency Bridge reports SMS as unsupported and calls as manual dialer only. | `src/features/auth/server/auth.js` (`requireEmailVerification: false`); `docs/SELF_HOSTED_INFRASTRUCTURE.md`; `src/app/api/emergency-bridge/alert/route.js`. | Decide whether self-hosted-only delivery is acceptable. If not, implement and test an approved mail relay and SMS/voice gateway/SIP provider with honest delivery receipts. Do not present in-app notifications as carrier delivery. |
| **P2 — Authentication verification script has a guaranteed late failure** | `scripts/verify-auth-flow.cjs` uses `chatPath` at lines 549–551, but the identifier is not declared anywhere in that file. The script will throw a `ReferenceError` if it reaches those assertions, after performing test database writes. | `scripts/verify-auth-flow.cjs`. | Define the intended room/thread endpoint and fixture before running it. Run only against a dedicated disposable test database; do not use the developer database for this script until its cleanup and isolation are confirmed. |
| **P2 — Evidence-view API has no identified frontend caller** | Static search found the Death Vault evidence endpoint and storage metadata, but no feature UI request to `/api/death-vault/protocol/evidence/...`. This may be intentionally API-only; it is not proof the endpoint is dead. | `src/app/api/death-vault/protocol/evidence/[caseId]/route.js`; `src/features/death-vault/server/protocol.js`; `src/features/death-vault/server/vault.js`. | Confirm whether reporters/verifiers are meant to review evidence in the UI. If yes, add the authorized view/download action and test unauthorized access; otherwise document the endpoint's intended client. |

## API wiring notes

- **Confirmed caller families:** Events (`useEventsWorkspace`), Family Care (`useFamilyCareWorkspace`/`CareContext`), Emergency Feed (`EmergencyContext` and workspace), Emergency Bridge (`useEmergencyBridge` and its clients), Death Vault (`useDeathVaultWorkspace`), Beneficiary Access (`useBeneficiaryAccess`), Notifications, Messaging, Family Tree, Profile, Settings, and Social Feed contain frontend API calls.
- **Memorial report/vote is now wired:** `MemorialProtocolInbox` uses the authenticated report and vote endpoints, while the dry-run simulator remains local-only. Live database and multi-user protocol verification are still outstanding.
- Route presence and matching URL strings do not prove method, authorization, persistence, response mapping, or failure handling work. Each API needs a focused success/denial/invalid-input and persistence test before being marked production-ready.
- No source file was classified as “useless” solely due to size or a missing static URL match.

## Verification status

| Check | Result |
|---|---|
| Source inventory / zero-byte scan | **Pass:** 452 source files; zero zero-byte files |
| `npm run lint` | **Pass** |
| `npm run build` | Not rerun for this documentation-only audit. The previous integration session reported it passed; treat that as prior evidence, not a fresh result. |
| Memorial report/vote UI-to-API workflow | **Wired:** 14 focused Memorial tests, lint, and production build pass; live database/multi-user integration not run |
| `npm run auth:verify` | **Not run:** the script uses an undeclared `chatPath` and performs database writes; repair and isolate it first |
| SMTP, carrier SMS/voice, local face service | **Not live-verified** |
| Clean Linux migration replay | **Not verified** |
| Multi-user integration across all business features | **Not verified** |

## Readiness assessment

- **Development preview:** suitable for continued development, subject to normal local setup and feature-level verification.
- **Production:** **not ready** based on the confirmed safety gate, migration portability warning, unimplemented external delivery, optional/unverified biometric service and licensing, and unverified live multi-user behavior across protected features. The Memorial workflow is now wired but lacks live service-level verification. The local lint/build pass does not change that assessment.

## Suggested remediation order

1. Keep the production gate; decide delivery and biometric-provider requirements.
2. Repair and isolate `auth:verify`; establish a reliable test database and regression suite.
3. Run clean migration replay on the target Linux database configuration.
4. Complete multi-user authorization/privacy tests for each protected feature, including the newly wired Memorial protocol, and verify English/Bengali UI behavior before reconsidering the production gate.

## Safe-deletion audit

**Conclusion: no application source file is confirmed safe to delete.** No files were deleted during this audit.

A static import graph over 442 JavaScript/JSX/TypeScript source files found one module outside the Next.js application entry-point graph: `src/mocks/socialFeed.js`. It is still imported by `scripts/verify-social-feed-logic.cjs` as fictional test data, so deleting it would break a regression check. Keep it unless that test is deliberately rewritten and rerun.

### Re-creatable local artifacts

These are not application source and may be removed to reclaim disk space **only after confirming no development server, build, test, or editor task is using them**. They are ignored by Git or generated locally and can be recreated:

- `.next/` — Next.js development/build output.
- `.next-auth-verify/` — isolated Next.js output selected by `AUTH_VERIFY_DIST_DIR=1` in `scripts/verify-auth-flow.cjs`.
- `tsconfig.tsbuildinfo` — TypeScript incremental-build cache.
- `next-env.d.ts` — generated Next.js type declarations; Next.js recreates it.

### Do not treat as disposable

- `familytree_dev.sql` is a local database dump and is explicitly ignored by `.gitignore`. Do not commit it; do not delete it until its owner confirms it is backed up or reproducible.
- `node_modules/`, `storage/`, and `services/local-photo-id/models/` are dependencies or local/private data. Removing them can require reinstalling packages, lose uploaded data, or require re-downloading model files. They are not recommended cleanup targets.
- Existing modified, deleted, and untracked worktree files belong to ongoing project changes. This audit does not authorize reverting or deleting any of them.

## Memorial refactoring follow-up

The behavior-preserving refactor extracts persisted-profile/verifier change detection and dry-run protocol classification from `useMemorialWorkspace.js` into `src/features/memorial/workspaceState.js`. It also moves API-response-to-UI mapping into `src/features/memorial/mappers.js`; the existing `mapApiMemorialToUiState` export is preserved. API request/response handling now lives in `src/features/memorial/client.js`. HTTP errors, network failures, and malformed JSON are surfaced as failures; malformed responses can no longer become `{ ok: true }`. API payload shape, request destinations, empty-state fallback, normalization, dry-run-only protocol behavior, and UI copy remain unchanged. Regression coverage is in `tests/agent-1/memorial-client.test.cjs` and `tests/agent-1/memorial-workspace-state.test.cjs`.

Validation after this refactor:

- `node --test tests/agent-1/memorial-client.test.cjs tests/agent-1/memorial-workspace-state.test.cjs tests/agent-1/memorial-domain.test.js` — **12/12 passed**.
- Targeted ESLint and `npm run lint` — **passed**.
- `AUTH_VERIFY_DIST_DIR=1 npm run build` — **passed after the API client extraction**, including TypeScript and 90 static pages. The isolated build directory avoided the active `.next/dev` server.

## Memorial real report/vote workflow

The Memorial page now includes an authenticated family report and verifier inbox even when the signed-in user has not created an archive. `GET /api/memorial/reports` is limited to active FamilySpace memberships, lists only other owners' consent-enabled active archives, and returns active cases only to their reporter or currently assigned active verifiers. Its response omits archive entries and other voters' identities. Report submitters cannot vote on their own cases.

Report submission now rechecks consent, active membership, current profile stage, and at least two other active assigned verifiers with active membership inside the serializable transaction. The UI calls the existing report/vote endpoints, supports confirm/reject/withdraw, prevents repeat clicks while a request is pending, refreshes server state after success, and exposes retry/error states. The evidence field is explicitly a label only; no evidence file is uploaded. The local dry-run simulator remains separate.

Focused policy tests cover member-space scoping, owner/consent exclusion, active verifier eligibility, reporter vote restrictions, quorum counts, and minimal response data.

Validation for this workflow:

- Memorial regression suites — **14/14 passed**.
- English/Bengali Memorial translation-key parity — **passed**.
- `npm run lint` — **passed**.
- `AUTH_VERIFY_DIST_DIR=1 npm run build` — **passed**, including Prisma client generation, TypeScript, and 90 static pages.
- Live database and multi-user service-level integration were not run; no database data was modified.

## Refactoring follow-up (2026-12-25)

The findings above record the audit snapshot. The following code changes were completed afterward:

- [x] Scope Family Care task and prescription access to the approved person and category; share one policy between list and detail routes.
- [x] Move Events detail and Family Care task workflows from route handlers into feature servers; validate event co-organizers against active space membership.
- [x] Run account media cleanup after Better Auth confirms deletion; clean Memorial media when its profile is deleted, preserve retained attachments, and commit entry metadata with media metadata in one transaction.
- [x] Replace Profile's private Social Feed imports with its client interface.
- [x] Split Vault and Memorial owner, item, audience, serialization, and media responsibilities into focused server files; extract Messaging actions from the workspace hook.
- [x] Localize shared loading, error, and retry defaults in English and Bengali.
- [x] Remove the unreferenced `death-vault/vaultStore.js` module.

Validation at that refactoring stage: `npm run test:unit` passed (29/29), `npm run lint` passed, and `npm run build` passed.

### Media cleanup and isolated database follow-up

- [x] Added persistent pending deletion markers and a reference-aware retry worker for Vault and Memorial files. Application servers retry every ten minutes; operators can run `npm run media:cleanup`.
- [x] Added a real-database media cleanup test using a disposable database and temporary files. The referenced file stayed intact; a later retry removed it after its database row was deleted.
- [x] Ran the API-only multi-user auth/family/care/events/profile/settings/notification/messaging suite against a newly created disposable MySQL database, then removed that database. Care grants hid other categories, invited event access changed only after an authorized co-organizer assignment, and account deletion removed fictional Vault and Memorial files after database deletion.
- [ ] Update the separate browser UI verifier's Family Tree selectors and rerun its English/Bengali walkthrough. The API-only suite does not cover the current browser UI or all Death Vault/Memorial multi-user flows.

Latest checks: `npm run test:unit` passed (31/31), `npm run lint` passed, `npm run build` passed, and `npm run media:cleanup` completed with no pending files. Fresh disposable MySQL databases passed migration deployment, the API-only multi-user suite, and the media cleanup database test; each test database was removed afterward. The full browser verifier reached its Family Tree walkthrough and failed on outdated UI selectors.
