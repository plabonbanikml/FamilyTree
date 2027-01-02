# Single-user live QA and MariaDB persistence audit

**Run date:** 2026-12-26 (Asia/Dhaka)  
**Target:** `http://localhost:3000`, MariaDB `familytree_dev`  
**QA account:** `qa.audit.1798261875804@familytree.local` (`21ba9096-2a4a-48ea-be21-a781868cddec`)  
**Method:** Headless Chrome at 1280×800, real UI interactions, reloads, and read-only MariaDB `SELECT`/`SHOW` queries. No source, schema, migration, config, or environment file was edited. Only this report was written. The QA account was retained.

## Side-by-side walkthrough

| Step / route | Single-user activity performed and DB result | Problems found (severity and exact evidence) |
|---|---|---|
| 1 · `/` | Opened English landing page at 1280×800. `documentElement.scrollWidth` equaled `innerWidth` (1280). No DB write expected. | None. |
| 2 · `/bn` | Opened Bengali landing page at 1280×800. Horizontal document overflow check passed (1280 = 1280). | None for overflow. Exact hero line wrapping was not visually assessed. |
| 3 · `/register` | Registered **one** new fictional account, saw 10 distinct displayed recovery-code elements, clicked **Continue to dashboard**, and reached `/dashboard`. MariaDB: `user` 23→24, `authaccount` 23→24, `userrecoverycode` 20→30. Recovery-code values are deliberately omitted. | None. External email/SMS is correctly described as disabled. |
| 4 · `/dashboard` (empty) | Opened after registration. Showed “Good morning, Audit,” no care tasks, no upcoming events, and no family moments; no pre-existing fictional family names appeared. No write expected. | None. |
| 5 · `/social-feed` (before space) | Opened before creating a Family Space. Feed was empty and displayed an **Open Family Tree** link. No write expected. | **Medium:** no explicit no-space guidance. The page said “Invite family members in Family Tree to see them here” before any Family Space existed; it did not tell the user to create or join a space first. |
| 6 · `/profile` | Saved a fictional biography and “Test City,” uploaded the existing repository favicon as the QA avatar, then reloaded. The avatar rendered (`naturalWidth > 0`) and `User.image` pointed at `/api/profile/images/avatar?...`; `profileimage` 25→26 and `userprofile` 15→16. | None for persistence or eventual rendering. A first-frame Topbar avatar flash was not conclusively measured. |
| 7 · `/family-tree` | Created “QA Audit Family”; quick-added “QA Parent One” as Audit Tester’s parent, then “QA Child Two” as that selected parent’s child. The dialog correctly named each target. Reload retained the real space and all 3 people; SQL found 3 `PUBLISHED` people and 2 new relationships. `familyspace` 3→4, `membership` 17→18, `person` 25→28, `relationship` 34→36. | None in the tested path. The space switcher was visible after reload; duplicate dropdown entries were not directly counted. |
| 8 · `/social-feed` (after space) | Created one image post, clicked **Love**, commented, and reloaded. Post, one reaction, one comment, and image all persisted. Exactly **one** `POST /api/social-feed` was observed for the create action. `socialpost` 15→16, `socialreaction` 15→16, `socialcomment` 14→15. | None. |
| 9 · `/events` | Created “QA Noon Gathering” for Dec 29 at 12:00–14:00 local, reloaded, and opened Edit: fields remained `12:00` and `14:00`. SQL stored `06:00` and `08:00` in MariaDB, consistent with Asia/Dhaka UTC+6. Switched to Planned, RSVP’d **Going**, added a preparation task, created a poll, voted **Rice**, and duplicated the event. `familyevent` 7→9, `eventguest` 32→33, `eventtask` 5→6, `eventpoll` 3→4. Poll JSON contains the QA user ID exactly once in the Rice votes. | None in the tested path. |
| 10 · `/family-care` | Created “QA hydration check,” marked today’s occurrence **Completed**, created “QA Test Medicine” prescription, reloaded, and reopened Medical. Completed state and prescription survived. `caretask` 6→7, `careoccurrence` 2→3 (`status=completed`), `careprescription` 4→5. | None. |
| 11 · `/emergency` | Created “QA urgent help,” saw “1 family member involved,” verified the QA avatar image loaded, added an update and a comment, resolved with a summary, and reloaded. History showed **Resolved**. `emergencyupdate` 3→4, `emergencycomment` 1→2; one of the two new `emergencyalert` rows is this resolved alert. | None. Singular member wording and avatar rendering passed. |
| 12 · `/emergency-bridge` | Created one QA card with fictional contact data, reloaded, and saw **Scan & Alert Log (1)** after the public alert. `emergencybridgecard` 5→6, `emergencybridgelog` 2→3; the second new `emergencyalert` row is the active “Emergency QR Scan” alert. | None on card persistence. |
| 13 · `/bridge/[token]` | Opened the actual card URL in both authenticated and separate unauthenticated browser contexts. Both showed only the card’s consented emergency fields; unauthenticated **Log Emergency Alert** worked and produced one persisted log plus an in-app notification. The page explicitly said no external SMS or automated phone call was placed. The public token is omitted from this report. | **Low:** after one alert, success copy said “1 active family member(s) notified in-app.” The `(s)` form is visibly wrong for one recipient. |
| 14 · `/bridge/identify` | Opened the photo-ID portal and inspected copy. It identifies offline InsightFace `buffalo_l` at `127.0.0.1:8091` and explicitly says external SMS and automated carrier calls are disabled. No photo was submitted; no DB write expected. | **[SINGLE-USER LIMIT]** Multi-person photo matching and notification fan-out were not exercised. The optional local model was not tested. |
| 15 · `/rooms` | Created “QA Live Room,” reloaded, and found the room again. `chatthread` 9→10, `chatparticipant` 41→42. | **Medium:** after reload the list said “1 in video room,” while the room detail said “In live voice (0)” and “No one is in the live call yet.” The list count appears to describe a chat participant as a live call participant. |
| 16 · `/messages` | Opened conversations and the new room. Empty-state copy said to start a conversation once another member joins; **New chat** was disabled. No direct-message write expected. | **[SINGLE-USER LIMIT]** 1-on-1 chat cannot be created without a second active account. |
| 17 · `/groups` | Opened group list. It was empty and **Create Group** was disabled. No group write expected. | **[SINGLE-USER LIMIT]** Group creation requires another active member. |
| 18 · `/friends` | Opened suggestions and request/friends tabs. No verified suggestions or requests were available. No write expected. | **[SINGLE-USER LIMIT]** Friend request/acceptance could not be tested with the QA account alone. |
| 19 · `/notifications` | Opened the new Bridge notification, clicked **Mark as read**, and reloaded. Unread count changed 1→0 while **Action still pending** remained. SQL shows `readAt` populated, `resolvedAt=NULL`, `actionRequired=1`; `notification` 1→2. | None. Read state and action state stayed separate. |
| 20 · `/death-vault` | Created “QA Legacy Vault,” created an unassigned sealed note, and reloaded. The item remained. `deathvault` 1→2, `vaultitem` 1→2; SQL found a 44-byte `noteCiphertext` and no plaintext match for the note. Inspected Safety & Protocol and its activity log. | **Medium:** immediately after the DB-backed save, toast said “Vault item added to this temporary demo.” **Low:** readiness copy said “1 releasable item(s) currently have no beneficiary assigned.” |
| 21 · `/beneficiary-access` | Opened the live linked vault overview. It showed 1 sealed item, 0 beneficiaries, and 0 verifiers; no write expected. | **[SINGLE-USER LIMIT]** Beneficiary assignment and independent verifier quorum were unavailable. |
| 22 · `/memorial` | Created private archive, saw the QA portrait render, added one private-draft entry, observed immediate “Saved privately to your life archive” feedback, and reloaded. Exactly one entry remained. Inspected Consent, Dry-Run preview, and sealed Memorial view. `memorialprofile` 1→2, `memorialentry` 1→2. | **[SINGLE-USER LIMIT]** Dry-Run says to link at least one family account; 2+ independent verifiers and publication could not be tested. |
| 23 · `/settings` | Inspected Notifications copy, switched Family invitation alerts from on to off, saved and reloaded. UI stayed off; SQL `usersettings.familyInvitationAlerts=0` for QA user (`usersettings` 2→3). Avatar rendered after reload. | None. First-frame Topbar avatar flash remains unverified. |
| 24 · `/dashboard` (populated) | Revisited. It showed the QA care task, real family tree, event, post, memorial, and Bridge alert. No new write expected. | None. |
| 25 · `/bn/dashboard` | Opened Bengali dashboard, clicked the Bengali **Dark** appearance option, and reloaded. `<html>` stayed `dark`; Bengali date and numeric formatting appeared. QA-authored content retained its original language. | None in the tested path. |
| 26 · logout → `/bn/login` → `/bn/dashboard` | Logged out from the Bengali UI, reached `/bn/login`, signed back in with only the QA account, and returned automatically to `/bn/dashboard`. A later fresh browser login also reached `/dashboard`. `authsession` ended 72→74 across registration/login cycles. | None. The Bengali locale correctly remained prefixed during this cycle. |

## MariaDB persistence summary

Global row counts were recorded **before registration** and after the walkthrough. Each changed table is listed below. Counts are evidence of persistence, and QA-owned rows were additionally checked by user, space, vault, event, or profile ID. Initial `ACTIVE` rows in `vaultreleasecase` and `memorialpassingreport` are initialization records with null reporter IDs, not user-submitted passing reports.

| Table | Baseline | After |
|---|---:|---:|
| `auditevent` | 3 | 6 |
| `authaccount` | 23 | 24 |
| `authsession` | 72 | 74 |
| `careoccurrence` | 2 | 3 |
| `careprescription` | 4 | 5 |
| `caretask` | 6 | 7 |
| `chatparticipant` | 41 | 42 |
| `chatthread` | 9 | 10 |
| `deathvault` | 1 | 2 |
| `emergencyalert` | 5 | 7 |
| `emergencybridgecard` | 5 | 6 |
| `emergencybridgelog` | 2 | 3 |
| `emergencycomment` | 1 | 2 |
| `emergencyupdate` | 3 | 4 |
| `eventguest` | 32 | 33 |
| `eventpoll` | 3 | 4 |
| `eventtask` | 5 | 6 |
| `familyevent` | 7 | 9 |
| `familyspace` | 3 | 4 |
| `membership` | 17 | 18 |
| `memorialauditevent` | 1 | 2 |
| `memorialentry` | 1 | 2 |
| `memorialpassingreport` | 1 | 2 |
| `memorialprofile` | 1 | 2 |
| `notification` | 1 | 2 |
| `person` | 25 | 28 |
| `profileimage` | 25 | 26 |
| `relationship` | 34 | 36 |
| `socialcomment` | 14 | 15 |
| `socialpost` | 15 | 16 |
| `socialreaction` | 15 | 16 |
| `user` | 23 | 24 |
| `userprofile` | 15 | 16 |
| `userrecoverycode` | 20 | 30 |
| `usersettings` | 2 | 3 |
| `vaultauditlog` | 1 | 2 |
| `vaultitem` | 1 | 2 |
| `vaultreleasecase` | 1 | 2 |

The other 32 tables in the baseline snapshot had unchanged global counts. No pre-existing account was logged into or targeted. A row-by-row unchanged proof for existing users is unavailable because the baseline captured aggregate counts, not hashes of each existing user row.

## Consolidated problems by severity

### Critical

None observed.

### High

None observed.

### Medium

1. **`/social-feed` before Family Space creation:** open the route as the new account before creating a space. The empty feed says “Invite family members in Family Tree to see them here” and offers **Open Family Tree**, without stating that a space must first be created or joined.
2. **`/rooms` after creating a room:** create a video room and reload the list. It says “1 in video room”; entering the room says “In live voice (0)” and “No one is in the live call yet.”
3. **`/death-vault` after saving a real item:** save the first item in a DB-backed vault. Toast says “Vault item added to this temporary demo.” The item exists in MariaDB and survives reload, so the copy falsely describes this as a demo save.

### Low

1. **`/bridge/[token]` after one public alert:** click **Log Emergency Alert** unauthenticated. Success text says “1 active family member(s) notified in-app.”
2. **`/death-vault` with one unassigned item:** readiness text says “1 releasable item(s) currently have no beneficiary assigned.”

### Single-user limitations

1. **`/messages`, `/groups`, `/friends`:** no second active account exists for direct chat, group membership, or friend interactions. Controls were disabled or no candidate was available.
2. **`/beneficiary-access`, `/memorial`, `/bridge/identify`:** independent verifier quorum, released beneficiary access, multi-person photo matching, and notification fan-out require additional consented members. The optional local InsightFace service was not exercised.

No 4xx/5xx responses or browser console/page errors were captured on the authenticated test page. The single social-post create action produced one `POST /api/social-feed`. Repeated writes to other endpoints corresponded to separate actions (for example two quick-add people, event edit/RSVP/task/poll/vote, and alert update/comment/resolve), not duplicate submissions. The public unauthenticated page was checked by visible success and MariaDB persistence; its separate console/network stream was not instrumented.

## Honest unverified items and limits

- Exact visual line wrapping of the Bengali hero at 1280×800; only horizontal document overflow was measured.
- Counting every option inside the Family Space dropdown after reload; the active real space and three DB people were confirmed.
- A first-paint Topbar avatar flash; eventual image load after reload was confirmed.
- Actual audio/video WebRTC call quality, cross-network TURN, photo-ID matching, GPS capture, carrier calls, and SMS/email delivery. External providers are intentionally disabled in self-hosted mode.
- Access control against a second account or a revoked member; the public card check used a separate unauthenticated context only.
- Full data export, attachment cleanup, account recovery, PIN recovery, death verification, real beneficiary unlock, and 2-verifier protocol completion.
- `npm run lint` and `npm run build` were not run: this was a strict live read-only audit, and `build` writes generated files. No source code was changed.

**QA account retained for inspection:** `qa.audit.1798261875804@familytree.local` — user ID `21ba9096-2a4a-48ea-be21-a781868cddec`.
