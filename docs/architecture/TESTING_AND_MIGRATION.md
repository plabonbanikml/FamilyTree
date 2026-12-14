# Testing and Incremental Migration

## Current verification setup

`package.json` currently defines:

```text
npm run dev
npm run build
npm run start
npm run lint
```

There is no package-level `test` script or dedicated test framework.

Existing scripts:

| Script | Type/scope | Prerequisites/output |
|---|---|---|
| `scripts/verify-family-tree-logic.cjs` | Node assertions for family members, tree transforms, invitations, en/bn key parity, development gate | Node; reads source/message files; no project output written |
| `scripts/verify-social-feed-logic.cjs` | Node assertions for post/comment/share logic, localization keys, development gate and route presence | Node; reads source/message files; no project output written |
| `scripts/verify-design-system.cjs` | Browser UI, theme, responsive, keyboard/overlay checks | running preview server, Chrome, external `playwright-core`; writes screenshots/results under `.next/design-system-qa/` |
| `scripts/verify-landing.cjs` | Browser landing, theme, responsive checks | running preview server, Chrome, external `playwright-core`; writes under `.next/landing-qa/` |
| `scripts/verify-localization.cjs` | Browser locale/routes/responsive checks | running preview server, Chrome, external `playwright-core`; writes under `.next/localization-qa/` |
| `scripts/verify-auth.cjs` | Browser authentication demo interactions | running preview server, Chrome, external `playwright-core`; inspect script for output behavior before running |
| `scripts/verify-dashboard.cjs` | Browser application preview and production-gate checks | running preview server, Chrome, external `playwright-core`; inspect script for output behavior before running |

The README documents optional Playwright setup via an external temporary prefix and the `PLAYWRIGHT_MODULE` environment variable. Dependencies must not be installed without approval. Browser scripts default to `http://localhost:3000`; `PREVIEW_URL` and `CHROME_PATH` can override these. Some browser scripts create screenshots and `results.json` in `.next/*-qa`.

## Historical frontend baseline

This section records an earlier frontend-only baseline. It predates the current Better Auth, API, Prisma, and MySQL implementation and must not be used as the current backend status. See [OVERVIEW.md](OVERVIEW.md) for the current implementation and its verification evidence.

The execution record for this baseline is in [BASELINE_REPORT.md](BASELINE_REPORT.md). At recording time, lint and the two Node logic scripts were executed. Build was not run because `.next/` contained existing dev/build/QA state, the dev-server process could not be inspected due access denial, and this Next.js version writes build output to `.next/`; the repository configuration could not be changed to an isolated `distDir` under the approved scope. Browser checks were unavailable because no preview server responded and `playwright-core` could not be resolved from the project or the documented temporary path.

No route-wide runtime or comprehensive feature interaction baseline is claimed. Existing historical design-system validation documentation is not evidence that the current full application route matrix passed in this baseline.

## English/Bengali route matrix

English uses unprefixed URLs; Bengali uses the `/bn` prefix. Current route ownership:

| English URL | Bengali URL | Current source | Current owner/status |
|---|---|---|---|
| `/` | `/bn` | `src/app/[locale]/page.js` | Landing |
| `/login` | `/bn/login` | `src/app/[locale]/login/page.js` | Auth demo |
| `/register` | `/bn/register` | `src/app/[locale]/register/page.js` | Auth demo |
| `/verify-email` | `/bn/verify-email` | `src/app/[locale]/verify-email/page.js` | Auth demo |
| `/forgot-password` | `/bn/forgot-password` | `src/app/[locale]/forgot-password/page.js` | Auth demo |
| `/reset-password` | `/bn/reset-password` | `src/app/[locale]/reset-password/page.js` | Auth demo; `loading.js` sibling |
| `/demo` | `/bn/demo` | `src/app/[locale]/demo/page.js` | development-only redirect to dashboard |
| `/design-system` | `/bn/design-system` | `src/app/[locale]/design-system/page.js` | temporary showcase; deployment restriction/removal needed before public launch |
| `/dashboard` | `/bn/dashboard` | `src/app/[locale]/(application)/dashboard/page.js` | development-gated preview |
| `/family-tree` | `/bn/family-tree` | `src/app/[locale]/(application)/family-tree/page.js` | development-gated preview |
| `/social-feed` | `/bn/social-feed` | `src/app/[locale]/(application)/social-feed/page.js` | development-gated preview |
| `/notifications` | `/bn/notifications` | `src/app/[locale]/(application)/notifications/page.js` | development-gated preview |
| `/messages` | `/bn/messages` | `[module]/page.js`, `module === "messages"` | development-gated preview |
| `/events` | `/bn/events` | `[module]/page.js` | development-gated preview |
| `/emergency` | `/bn/emergency` | `[module]/page.js` | Emergency Feed/coordination preview, not Emergency Bridge |
| `/family-care` | `/bn/family-care` | `[module]/page.js` | development-gated preview |
| `/death-vault` | `/bn/death-vault` | `[module]/page.js` | local-only legacy preview |
| `/profile` | `/bn/profile` | `[module]/page.js` | preview; `?member=` selects a displayed member |
| `/settings` | `/bn/settings` | `[module]/page.js` | preview, account section |
| `/privacy-security` | `/bn/privacy-security` | `[module]/page.js` | settings preview, privacy section |

The application route group checks `NODE_ENV` and returns not found outside development. This is not a session authorization system. Unknown dynamic module behavior should be checked against `notFound()` and current configured module entries. Browser status, titles, rendering, console, query compatibility, and loading behavior have not all been verified in the current baseline.

## Existing functionality inventory and baseline coverage

Statuses in the linked `BASELINE_REPORT.md` are actual executed checks only. A page-load check is not equivalent to feature pass.

| Capability | Existing preview behavior (source inspection) | Automated verification currently present | Coverage limitations / future regression requirement |
|---|---|---|---|
| Authentication | mock login/register/OTP/recovery/reset forms | `verify-auth.cjs` | executed only if browser prerequisites work; future server auth needs security/integration checks |
| Dashboard | mock schedules/events/activity and notification summary | `verify-dashboard.cjs` | interaction coverage not independently established here |
| Family Tree | canvas, member list/details, invitation state | `verify-family-tree-logic.cjs` | no current browser script for tree UI in the listed README commands |
| Social Feed | post/comment/share interactions and context state | `verify-social-feed-logic.cjs` | browser interaction suite not listed |
| Messaging | conversation/chat panel demo | no dedicated script found | message CRUD, dialogs, keyboard and attachments need future e2e coverage |
| Events | event calendar/list, RSVP and event workspace preview | no dedicated script found | creation/edit/RSVP/polls/tasks/expenses need feature coverage |
| Emergency Feed | feed/case create-edit, role preview, coordination slots/tasks/comments/history | no dedicated script found | distinguish from Emergency Bridge; lifecycle and permissions are mock-only |
| Family Care | task schedule, care request/grant and medical-record preview | no dedicated script found | access controls are client-side demo state, not authorization |
| Death Vault | local list/edit/release-rule/file-preview demo | no dedicated script found | never treat as secure storage/release; high-priority future access tests |
| Notifications | in-memory read/unread state and history/panel | dashboard script may exercise integration; no dedicated script | notification read state must remain separate from action completion |
| Profile | local edits, selected member, shares and image preview | no dedicated script found | `?member=` compatibility and profile-to-feed behavior require regression |
| Settings | local settings controls and confirmation drafts | no dedicated script found | no persistent account/security effect exists |
| Theme switching | Light/Dark/System via shared provider | design-system, landing scripts | current application theme/route combination needs runtime baseline |
| Language switching | `next-intl` English/Bengali route navigation | localization and multiple browser scripts | all feature routes, long Bengali strings, query/hash preservation need matrix coverage |
| Responsive layouts | design-system/landing/localization scripts at listed widths | browser scripts, if prerequisites available | feature workspaces require representative narrow viewport checks |
| Demo restrictions | `NODE_ENV` checks and documented production 404 behavior | logic scripts inspect gate; dashboard browser script includes a production-related flow | production build/start status not verified in this baseline |

## Regression sequence before refactoring

1. Record current working tree/user changes and preserve them; do not reset/clean.
2. Run `npm run lint` and two Node logic scripts.
3. Run `npm run build` only when its output directory is safe and isolated from active `.next` dev state; do not silently change configuration to force success.
4. If README prerequisites are available, start the documented dev server and run design-system, landing, localization, auth, and dashboard browser scripts. Review each script’s output path before execution.
5. Record English and Bengali route status/title/rendering, unknown route, query parameter, console, theme, and demo-gate behavior.
6. Record feature interactions individually. Do not infer feature pass from a successful HTTP response.
7. Preserve a pre/post report for every move or component extraction.

## Refactoring sequence and acceptance

| Phase | Scope | Acceptance criteria |
|---|---|---|
| 01 Architecture Contract & Documentation | architecture docs and concise `AGENTS.md` rules | ownership, dependencies, current/planned scope, temporary exceptions, and regression rules documented without claiming code enforcement |
| 02 Baseline Regression Testing | existing lint/build/logic/browser checks and route/feature inventory | actual statuses recorded; blocked prerequisites and untested areas explicit; no source fixes hidden in baseline |
| 03 Module Ownership Cleanup | approved dependency ownership, especially Emergency Feed and dashboard/profile cross-feature imports | all consumers/imports/routes/providers/mocks/translations/scripts inventoried; no behavior change without tests |
| 04 Folder Structure Optimization | approved file moves only | imports updated atomically; no duplicate copies/stale paths; lint/build and affected feature checks pass |
| 05 Dedicated Route Migration | one route at a time from `[module]/page.js` | old English/Bengali URLs, metadata, navigation, query behavior and unknown-route fallback match; dispatcher retained until every branch is checked |
| 06 Module Boundary Enforcement | report-only scan then carefully staged rules | legitimate app route composition allowed; known exceptions resolved/documented; private cross-feature, client-server, cycles detected |
| 07 Large Component Refactoring | one component/feature at a time | same user-visible states, callbacks, context ownership, keyboard/focus, translations and responsive behavior |
| 08 Mock Data Ownership Improvement | fixtures and landing/dashboard data source | every consumer accounted for; preview workflows and tests unchanged; mocks excluded from future production server paths |
| 09 Final Architecture Validation | complete changed surface | all available checks rerun; failures/unavailable checks explicit; no route or locale regression |

The current application already includes MySQL, Prisma, Better Auth sessions, and protected API routes. Additional backend work such as production storage, realtime delivery, jobs, and audit logging remains future scope and should be planned as a separate phase.

## Rollback and risks

- Use one reviewable branch/commit per phase or narrow migration unit when Git workflow is authorized/configured. Current project instructions say Git setup is deferred; this document does not create branches or commits.
- Do not bundle route moves, provider changes, mock moves, and component extraction together.
- On failure, revert only the failing focused change and keep the baseline/user changes intact.
- Main risks: `[module]` branch omissions, `/bn` route regressions, provider remount/state loss, mock shape changes, profile-to-social-feed behavior, dashboard data ownership, incomplete feature interaction coverage, and falsely treating client role checks as security.

## Future testing improvements

After separate approval, consider deterministic unit tests for care, emergency, events, and vault pure rules; integration tests for contexts/data contracts; e2e coverage for feature workflows; negative authorization tests for future backend resources; and dependency-boundary/circular-import checks. Do not install a test or dependency-boundary package without approval. Add CI only when repository workflow is assigned.
