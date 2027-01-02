# Authenticated follow-up QA — 2 January 2027

Tested the latest working tree at `http://localhost:3000` using headless Chrome/Playwright and the configured local XAMPP database. Two newly created fictional accounts were used to check invitations, privacy, and member permissions. Browser forms and authenticated API requests were both exercised. No application source was edited.

## Three confirmed product issues

### 1. GEDCOM backup loses deceased status when the death year is unknown — high

Reproduction: mark the fictional father Deceased, leave the death year blank, save, export GEDCOM, then import that GEDCOM into a separate fictional family.

The original database person returned `isDeceased: true`. The export contained no `1 DEAT` tag. Import succeeded, but the imported father returned `isDeceased: false`. This is verified data loss across a real database export/import round trip.

Relevant code:

- `src/features/family-tree/server/gedcom.js:34` selects birth/death years but omits `isDeceased`.
- `src/features/family-tree/utils/gedcom.js:105` writes a death event only when `deathYear` exists. Export and parser both need to preserve a death event without a date.

### 2. Tree search results are still behind the canvas — medium

Reproduction: search `QA Father` in Tree view and click the matching result.

Normal pointer selection timed out. A separate `elementFromPoint` check at the result button's center confirmed that the button does not receive that point. The result's relationship label now correctly says Father; the stacking problem remains.

Relevant code: `SpaceTreeWorkspace.jsx:55` and `:70`; the toolbar is rendered immediately before `TreeCanvas`. The backdrop-filter stacking context needs review.

Evidence: [search-obstructed.png](search-obstructed.png).

### 3. Dark mode is only partly fixed — medium

The tree cards now correctly render a dark background, `rgb(36, 30, 41)`, with foreground `rgb(237, 229, 241)`. However, the member-details banner and relationship-calculator background still contain bright gradients; the member's pale name and some calculator text remain difficult to read.

Relevant code: `src/features/family-tree/components/MemberDetails.jsx:101` uses `via-[#FAF7F2]`; its header text uses the dark theme foreground. Other calculator gradients also need review. This is a visual finding; numerical contrast for the gradient was not measured.

Evidence: [tree-dark.png](tree-dark.png).

## Fixes verified successfully

- JavaScript-disabled login now submits POST and keeps the dummy password out of the URL. Successful authentication without JavaScript was not claimed.
- Invitation search hides location and occupation from an unrelated user, even when their profile is visible to family. After invitation acceptance, shared-family profile details become available as expected.
- Deceased status without a death year survives edit/save and browser reload. Quick-add also preserves the explicit status. The remaining defect is GEDCOM backup, described above.
- Search uses the correct Father kinship label.
- Tree cards and search toolbar now use semantic dark surfaces. The remaining member-details defect is described above.

## Other completed workflow checks

UI registration and recovery-code screen; UI login; profile edit and persistence; family creation and owner link; invitation send/accept; nonmember tree access rejection; accepted-member read access; joined member stays unplaced until explicitly linked; linking a joined member to the tree; non-admin invitation denial; ancestry-cycle rejection; stale-revision rejection; English mobile tree with no document overflow at 390×844; Bengali route and preservation of loaded original names; logout returning 401 for profile and tree; no unhandled browser page errors.

The placement API returns raw `linkedUserId` while tree reads expose `accountId`. Verification used the persisted tree link rather than assuming identical response fields. Bengali content was verified after the family data finished loading.

## Validation

| Command/check | Actual result |
| --- | --- |
| `npm.cmd run lint` | Passed, exit 0. |
| `AUTH_VERIFY_DIST_DIR=1` followed by `npm.cmd run build` | Passed, exit 0. Separate output avoided the running dev server's `.next` directory. |
| `npm.cmd run test:unit` | 30 passed, 1 failed. `tests/agent-1/memorial-domain.test.js:26` expects cooling for the fixed date `2026-12-31`, which is already past. This is a stale test expectation, not evidence of premature production publication. |
| `node scripts/verify-family-tree-logic.cjs` | Passed; reported 3,770 translation keys. |
| `node scripts/verify-family-tree-layout.cjs` | Passed. |
| `node scripts/verify-family-tree-security.cjs` | Passed. |
| Live browser/API observations | 39 recorded observations; five failing observations represent the three distinct product issues above. |

Node emitted the existing `MODULE_TYPELESS_PACKAGE_JSON` warnings during verification. The isolated integration runner was not used because `AUTH_VERIFY_DATABASE_URL` was not configured; these were targeted scenarios using fresh fictional fixtures in the local app database.

## Cleanup and scope

All two newly created fictional accounts and both newly created family spaces were deleted after testing, with ID and ownership checks before deletion. A final database count confirmed zero remaining fixtures. Existing user records were not used for testing. Credentials, recovery codes, and session cookies were not saved in the report or results.

Artifacts: [results.json](results.json), [English mobile tree](tree-mobile.png), [Bengali mobile tree](tree-bn-mobile.png), plus the search and Dark mode screenshots above. Files created by this check are confined to this report folder; temporary runner code is outside the repository.

This was a local development test. Production deployment behavior, exhaustive testing of other business modules, TOTP/password recovery, real touch gestures, and load/concurrency behavior were not verified in this pass.
