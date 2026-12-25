# FamilyTree — Security & Advanced QA Report

**Audit / Test Date:** 2026-12-25  
**Scope:** 7-category non-overlapping advanced & adversarial test battery executed against disposable MariaDB database `test` (69 tables bootstrapped from `prisma/linux-deploy/schema-bootstrap.sql`, cleaned back to `0` tables afterward) and live `http://localhost:3000` + `http://127.0.0.1:8091`.  
**Data Safety:** Production/dev database `familytree_dev` was **not** mutated (`User:22, FamilySpace:2, Person:22, FamilyEvent:5, EmergencyAlert:3, DeathVault:0, MemorialProfile:0, EmergencyBridgeLog:1` before and after).

---

## 1. Scorecard Summary

| # | Suite | Scope | Result |
|---:|---|---|---|
| 1 | **Concurrency & Race Conditions** | RSVP 5x, Event poll 4-user, Emergency shift cap=1, Profile/Settings optimistic lock 3x, Bridge `dispatchKey` idempotency 3x, Vault PIN brute-force | **6 / 7 PASS** (1 retry UX gap) |
| 2 | **Adversarial Security & Fuzzing** | Chromium XSS execution, SQLi / Unicode / Null-byte / RTL / 5KB fuzzing, Disguised EXE / 0-byte / Path Traversal uploads, Malformed JSON / 2.2MB DoS, CSRF Origin, Security Headers | **All attacks blocked** (5 HTTP headers missing) |
| 3 | **Deep Lifecycles, GEDCOM & Scale** | Death Vault full release + cooling quorum revocation + access key, Memorial consent + `?invite=`, GEDCOM 7-type round-trip + cycle reject, 2,101-person scale | **4 / 4 PASS** |
| 4 | **Load & Latency Benchmark** | 15 concurrent × 5 rounds (**675 HTTP GET requests**) across 8 APIs + Photo-ID `/health` | **PASS — 0% errors, p95 ≤ 244ms** |
| 5 | **WCAG / A11y, SEO & Link Audit** | 13 routes, 39 internal links, duplicate IDs, `alt`, labels, `<h1>`, `noindex`, keyboard Tab | **PASS (links/SEO/IDs)** (minor A11y gaps) |
| 6 | **Production Mode (`next start`)** | Real `NODE_ENV=production` on port `3012`: public routes, gated routes, static cache headers | **PASS — 8/8 public `200`, 4/4 gated `404`** |
| 7 | **Supply-Chain & Secret Hygiene** | 485-file static secret/XSS/`eval`/`console.log` scan + `npm audit` | **0 code hits** (2 High transitive CVEs) |

---

## 2. Prioritized Security & Hardening Backlog (Action Checklist)

Use this checklist when doing the dedicated security hardening pass before production launch.

### High — Production Security
- [ ] **Add HTTP Security Headers** in `next.config.mjs` (or `src/proxy.js`).
  - Currently `Cache-Control: no-store` is present on `/`, `/api/death-vault`, `/api/profile`, `/api/settings`.
  - **Missing on all 4 tested routes:**
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY` (or `SAMEORIGIN`)
    - `Content-Security-Policy` (self-hosted policy — remember zero external CDNs/APIs)
    - `Referrer-Policy: strict-origin-when-cross-origin` (or `same-origin`)
    - `Strict-Transport-Security` (enable on HTTPS production deployments only)
- [ ] **Verify `Secure` flag on session cookies under HTTPS**
  - On local HTTP (`http://localhost:3000`): `HttpOnly: true`, `SameSite: Lax`, `Secure: false`.
  - Confirm `Secure: true` is active when deployed behind HTTPS (`BETTER_AUTH_URL=https://...`).
- [ ] **Keep Production 404 Safety Gate until launch sign-off**
  - `src/app/[locale]/(application)/layout.js` currently calls `notFound()` when `NODE_ENV !== "development"`.
  - Verified live under `next start`: `/dashboard`, `/bn/dashboard`, `/family-tree`, `/design-system` all return `404`; all 8 public routes return `200`.

### Medium — Concurrency & Supply Chain
- [ ] **Add bounded retry on MariaDB `Serializable` conflict in `votePoll`**
  - File: `src/features/events/server/eventDetails.js` (lines ~162–193).
  - Observed under 4 simultaneous voters: `[200, 409, 409, 200]` (`persistedVotes: 2/4`). No votes were silently lost, but 2 users received `409` instead of automatic transaction retry.
- [ ] **Review `npm audit` High CVEs (`prisma` → transitive `mysql2`)**
  - `npm audit`: `0` Critical, `2` High (`prisma` direct, `mysql2` transitive), `0` Moderate, `1` Low.
  - Note: Runtime database adapter is `@prisma/adapter-mariadb`, not `mysql2`. Upgrade path reported by npm is `prisma@8.0.1` (SemVer major — test thoroughly in a branch before upgrading).

### Low — Accessibility (WCAG / ARIA)
- [ ] **Add visible `<h1>` headings on 4 routes** currently reporting `h1Count: 0`:
  - `/family-tree`
  - `/death-vault`
  - `/memorial`
  - `/settings`
- [ ] **Add accessible labels (`aria-label` / `<label htmlFor>`) to remaining unlabeled controls:**
  - `/death-vault`: 3 `<select>` elements + 2 toggle switch `<button>` elements
  - `/memorial`: 2 `<select>` elements
  - `/emergency-bridge`: 1 landmark `<input>` (`Optional landmark or hospital ER...`)
  - `/register`: 1 Radix terms checkbox button (verify label association)

### Operational / Licensing Notes (Before Public Launch)
- [ ] **Real Linux Migration Replay:** Replay `prisma/linux-deploy/schema-bootstrap.sql` on an actual Linux MySQL/MariaDB server (`lower_case_table_names=0`).
- [ ] **InsightFace `buffalo_l` License:** Pretrained weights are **Non-Commercial Research Only** (resolve license or swap model for commercial use).
- [ ] **`infra/coturn` Deployment:** Required for WebRTC voice/video calls across different networks/NATs.
- [ ] **Backup & Key Management:** Plan encrypted backups and recovery for `storage/vault-attachments/`, `storage/bridge-photos/`, and `storage/memorial-media/`.

---

## 3. Verified Security & Resilience Proofs (Already Solid)

- **Zero static risky patterns** across `485` scanned files (`src/` + `services/`): `0` `dangerouslySetInnerHTML`, `0` `eval(`, `0` `new Function(`, `0` `.innerHTML =`, `0` hardcoded AWS/private/JWT secrets, `0` `console.log` inside `src/app/api/**`.
- **XSS fuzzing in headless Chromium:** `xssExecuted: false` across `/social-feed`, `/events`, `/profile`.
- **SQLi / Unicode / null-byte / RTL / 5KB fuzzing:** `0` HTTP `500` responses; database intact.
- **File upload abuse & path traversal:** Disguised EXE (`MZ...`), 0-byte files, and `../../evil.exe` rejected with `400` on profile avatar, Death Vault attachment, and Emergency Bridge Photo ID endpoints.
- **Malformed JSON & oversized body DoS:** Broken JSON (`400`), JSON array (`400`), JSON string (`400`), and 2.2 MB body (`413`).
- **CSRF Origin check:** `Origin: https://evil.example` rejected with `403`.
- **Death Vault PIN brute-force lockout:** `[403, 403, 403, 403, 403, 429]`; **correct PIN during lockout returns `429`**.
- **Death Vault full lifecycle:** `report (200)` → `vote1 (200)` → `vote2 (200)` → `COOLING` → **revoke 1 verifier + expire cooling → reverted to `VERIFYING` (release blocked)** → restore verifier + expire cooling → `RELEASED` → wrong access key `403`, valid access key `200`, stranger `404`.
- **Digital Memorial full lifecycle:** Report blocked while `publishMemorial: false`; after opt-in `true` + quorum + cooling → `PUBLISHED`; stranger `GET` `403`, stranger candle `403`, valid `?invite=` token `200`.
- **GEDCOM integrity:** All **7 / 7** relationship types (`PARENT`, `ADOPTIVE_PARENT`, `STEP_PARENT`, `GUARDIAN`, `PARTNER`, `REPORTED_SIBLING`, `REPORTED_RELATIVE`) survived export/import round-trip; ancestry cycle rejected with `400`.
- **Concurrency guards:**
  - Event RSVP (5x parallel, same user): `[409, 200, 409, 409, 409]`, strictly `1` row.
  - Emergency Shift (`capacity: 1`, 3x parallel): `[200, 409, 409]`, strictly `1` volunteer booked.
  - Profile & Settings optimistic locking (3x `rev=0`): `1 × 200`, `2 × 409`.
  - Emergency Bridge `dispatchKey` idempotency (3x same key): `[200, 200, 200]`, strictly `1` log row.
- **Production static caching:** `Cache-Control: public, max-age=31536000, immutable`.
- **SEO & Links:** `0` duplicate DOM IDs, `0` images missing `alt`, `0` empty headings, `0` broken links (`39` checked), `100%` `noindex, nofollow` on private routes.

---

## 4. Performance Benchmarks

### Load Benchmark (15 Concurrent Clients × 5 Rounds = 75 req/endpoint)
| Endpoint | p50 | p95 | max | Throughput | Error Rate |
|---|---:|---:|---:|---:|---:|
| `GET /api/dashboard/overview` | 179 ms | 244 ms | 251 ms | 68.4 req/s | 0% |
| `GET /api/family-spaces` | 118 ms | 179 ms | 181 ms | 105.6 req/s | 0% |
| `GET /api/social-feed` | 146 ms | 174 ms | 176 ms | 90.7 req/s | 0% |
| `GET /api/events` | 179 ms | 205 ms | 205 ms | 74.2 req/s | 0% |
| `GET /api/family-care` | 171 ms | 210 ms | 212 ms | 78.6 req/s | 0% |
| `GET /api/emergencies` | 154 ms | 188 ms | 191 ms | 86.9 req/s | 0% |
| `GET /api/notifications` | 134 ms | 169 ms | 174 ms | 93.9 req/s | 0% |
| `GET /api/emergency-bridge` | 129 ms | 144 ms | 144 ms | 106.3 req/s | 0% |
| `GET http://127.0.0.1:8091/health` | 14 ms | 27 ms | 27 ms | 976.9 req/s | 0% |

### Large Family Tree Scale Test (2,101 Published People)
| Operation | Latency | Verified Result |
|---|---:|---|
| Overview (`?limit=2000`) | 929 ms | `totalPeople: 2101`, `hasMorePeople: true` |
| Search (`Scale Person 2099`) | 833 ms | Found |
| Full GEDCOM Export | 63 ms | `2101` `INDI` records exported |

---

## 5. How to Re-Run These Suites

All test scripts live under `tests/advanced-qa/`:

```powershell
# Against running http://localhost:3000 (read-only)
node tests/advanced-qa/load-benchmark.test.js
node tests/advanced-qa/a11y-seo-audit.cjs

# Against disposable `test` DB (bootstrap first, drop tables afterward)
$env:AUTH_VERIFY_DATABASE_URL = "<mariadb-url-pointing-to-test-db>"
node tests/advanced-qa/concurrency-race.test.js
node tests/advanced-qa/security-fuzz.test.js
node tests/advanced-qa/deep-lifecycles-scale.test.js
```
