# Single-user live QA — 26 December 2026

Tested the current, already-modified workspace using Chrome through Playwright, a running Next.js development server, and the configured local XAMPP database. The completed browser journey used `http://localhost:3002`, `AUTH_VERIFY_DIST_DIR=1`, and a matching `BETTER_AUTH_URL`. No public deployment was supplied or tested.

One fictional account was registered: `qa-single-1798279652438@example.invalid`. Its final display name is `Fictional QA Updated`. A private family space, `Fictional Single User QA Family`, contains that account's person, one fictional father, one fictional partner, and one fictional child. The account and family remain in the local database for inspection; the browser was logged out. Passwords, recovery codes, and session cookies are omitted from these artifacts.

## Result

The main registration → logout → login → profile → family space → family tree workflow works. Eight issues were observed, including a conditional password-in-URL issue, an obstructed search dropdown, and severe Dark mode readability problems. No application source was changed or fixes applied.

## Confirmed issues

### QA-01 — High: login falls back to GET and places the password in the URL when JavaScript is unavailable

- Reproduction: open `/login` in a browser context with JavaScript disabled, enter fictional email and a dummy password, and submit.
- Actual: navigation to `/login?email=...&password=...`; the server receives a GET request. Verified using the dummy marker `DUMMY-NOT-A-CREDENTIAL`, not an account credential.
- Impact: a submitted password can enter browser history and URL request logs. This was reproduced with JavaScript disabled; occurrence during slow or failed hydration remains a risk, not a separately verified timing scenario.
- Expected: safe submission or a clearly disabled form until client handling is ready; credentials must never enter a query string.
- Source: `src/features/auth/components/LoginForm.jsx:235` has no explicit method/action. `RegisterForm.jsx:163` has the same missing-method pattern; its no-JavaScript fallback was not independently retested in the clean server.

### QA-02 — High: tree search results are covered by the canvas and cannot be clicked normally

- Reproduction: in Tree view, search `Father Edited` in the tree search input and try clicking the matching person.
- Actual: the dropdown extends behind the relationship canvas. Playwright's normal click repeatedly reports that the `Relationship map` element intercepts pointer events and times out.
- Expected: matching people appear above the canvas and can be selected with the pointer.
- Evidence: [tree-search.png](tree-search.png).
- Source: `src/features/family-tree/components/SpaceTreeWorkspace.jsx:53` and `:67`; inspect the stacking context around the search toolbar and canvas.

### QA-03 — High: Dark mode leaves bright tree surfaces with pale text

- Reproduction: use Profile menu → Dark while the family tree and member details are visible.
- Actual: tree cards, controls, search toolbar, relationship calculator, and quick-add buttons retain light surfaces while text changes to the dark theme's pale foreground. Several names and control labels are difficult to read.
- Expected: semantic surface/foreground tokens keep all tree content readable in Light, Dark, and System modes.
- Evidence: [tree-dark.png](tree-dark.png).
- Source examples: `TreeCanvas.jsx:138`, `SpaceTreeWorkspace.jsx:53`; related member-detail surfaces also need review. This is a visual finding; a numerical WCAG contrast audit was not performed.

### QA-04 — Medium: deceased status silently disappears when the death year is unknown

- Reproduction: edit the fictional father, enable Deceased, leave the optional death year empty, save, and reopen the editor.
- Actual: save succeeds, but Deceased reopens as `false` and no deceased status is retained.
- Expected: persist deceased status independently of the date, or explain and validate a required year before accepting the save.
- Source: `EditMemberDialog.jsx:19` derives status solely from `deathYear`; `:31` submits no death year when the field is blank.

### QA-05 — Low: search shows a generic relationship for a confirmed father

- Reproduction: search for the father after creating the parent relationship.
- Actual: the search result says `Family member`, while the tree card and Members view say `Father` for the same person.
- Expected: use the same computed kinship label across search, tree, and list.
- Evidence: the result's text was read from the rendered DOM; [tree-search.png](tree-search.png) also shows the clipping issue.
- Source: `SpaceTreeWorkspace.jsx:92` reads `person.roleKey`; the hook separately computes `roleKeyMap` for the other views.

### QA-06 — Low: Bengali profile biography inherits English language metadata

- Reproduction: save `কাল্পনিক QA পরিচিতি — family test` as the biography and open the English profile page.
- Actual: the text is preserved correctly, but its nearest `lang` ancestor is `en`.
- Expected: mark original-language content with the appropriate language metadata, as required by the repository localization rules.
- Source: `src/features/profile/components/ProfileHero.jsx:77` renders the biography without a language attribute.

### QA-07 — Low: singular tree counts use plural English nouns

- Reproduction: open the newly created family before adding relatives.
- Actual: the canvas displays `1 members` and `1 generations`.
- Expected: `1 member` and `1 generation`, using locale-aware plural messages.
- Evidence: observed in the rendered tree text immediately after space creation and after reload.

### QA-08 — Low: future profile birthday gives only a generic save error

- Reproduction: Edit profile → Birthday `2099-01-01` → Save profile.
- Actual: the date is rejected and the dialog stays open, but the user sees only `Could not save profile changes. Please try again.` There is no field-specific explanation that the birthday is in the future.
- Expected: an inline future-date message and/or a date input maximum; retain server validation.
- Source: `src/features/profile/components/EditProfileDialog.jsx` and `hooks/useProfileWorkspace.js` save-error handling.

## Completed checks

| Area | Actual result |
| --- | --- |
| Empty registration form | Nine fields/controls marked invalid after client hydration. |
| Registration | Real Better Auth signup returned 200; recovery-code screen appeared; continued to dashboard. Recovery-code content was not saved. |
| Logout and login | Initial sign-out succeeded; empty login marked two fields invalid; wrong password returned 401 with a visible error; correct password navigated to dashboard. |
| Profile text and persistence | Display name, Bengali biography, fictional location, occupation, education, and contact saved; API and browser reload preserved values. |
| Profile privacy defaults | `visibleToFamily`, `showBirthday`, and `showContact` remained false. Other-user privacy was not tested. |
| Avatar | Uploaded a tiny PNG fixture through Change photo; PUT returned 200, profile returned a versioned avatar URL, and image elements loaded after reload. |
| Profile layout | At 390px viewport width, document scroll width was also 390px. |
| Family creation | UI created one DB family with OWNER role and one linked self person; reload retained it. |
| Relative creation | Added father, Bengali-named female partner, and child through quick-add UI; names, explicit genders, years, and relationships were persisted. Bengali partner was stored with `lang: bn`. |
| Member edit | Renamed father; reload preserved the change. Clearing birth year and biography saved null values correctly. |
| Duplicate-name UI | Existing child name showed duplicate handling and disabled Save until the distinct-person condition is satisfied. |
| Future tree birth year | Year 2099 was invalid according to the input validity state. |
| Invalid year chronology API | Attempting birth year 2020 with death year 2010 returned 400 `invalidInput`; no person was added. |
| Ancestry cycle API | Attempting self → existing father as parent returned 400 `ancestryCycle`. |
| Stale member revision API | PATCH with old revision 0 returned 409 `conflict`. |
| Members view and kinship | Both initial members appeared in the list; father details correctly showed Father and Paternal side. |
| Relationship review | Proposed partner → child parent relationship through the UI and approved it. The approval PATCH returned 200; a subsequent tree read confirmed four persisted edges. An immediate read before the request completed still showed three, so it was not treated as a failure. |
| GEDCOM export | UI generated a downloadable GEDCOM 5.5.1 file with four people and UTF-8 Bengali content. Export occurred before the fourth edge was approved. |
| Bengali tree | `/bn/family-tree` displayed translated controls and retained original English/Bengali person names. |
| Mobile tree | At 390px viewport width, document scroll width was 390px; tree and mobile details controls rendered. Touch gestures were not exercised. |
| Theme switching | Light ↔ Dark switching worked; Dark visual failure is QA-03. System preference behavior was not independently exercised. |
| Final logout and protected APIs | UI logout navigated to `/login`; profile, family-space list, and this private tree each returned 401 afterward. |
| Browser runtime | No `pageerror` events were recorded on the primary test page. |
| Lint | `npm.cmd run lint` exited 0. |
| Production build | `npm.cmd run build` exited 0, including compilation, TypeScript, and static generation. Runtime journey used development mode. |
| Existing tree checks | `node scripts/verify-family-tree-logic.cjs`, `node scripts/verify-family-tree-layout.cjs`, and `node scripts/verify-family-tree-security.cjs` all passed. Logic verification reported 3,727 translation keys. |

## Evidence and limits

- [Desktop tree](tree-desktop.png), [search obstruction](tree-search.png), [Dark mode](tree-dark.png), [English mobile tree](tree-mobile.png), [Bengali mobile tree](tree-bn-mobile.png), [desktop profile](profile-desktop.png), [mobile profile](profile-mobile.png), [fictional GEDCOM export](fictional-family.ged).
- Desktop screenshots used 1440×1000; mobile screenshots used 390×844. Screenshots are snapshots, not proof of every control's functionality.
- The first server was run on port 3000 while a production build also used `.next`. Its registration failure was inconclusive. The completed journey used a separate development build directory. The initial alternate-port attempt returned 403 until `BETTER_AUTH_URL` matched port 3002; that setup mismatch was corrected and is not counted as a product bug.
- Existing source changes and untracked files were present before QA and were preserved. New QA artifacts are confined to this folder.
- No second account, multi-user access, invitation acceptance, merge/undo, GEDCOM import, large-tree load, real touch device, TOTP/recovery/reset flow, cover upload, exhaustive accessibility audit, or production deployment runtime was tested. This report does not claim those pass.
- Minor developer-tooling observation: all three tree verification commands emitted Node's `MODULE_TYPELESS_PACKAGE_JSON` warning and reparsed imported JavaScript as ES modules. They still passed; this warning is separate from the eight user-facing findings.
