# FamilyTree

CSE3422 Software Engineering Lab · Five-member team · Scrumban

A frontend-first Next.js App Router project using JavaScript, Tailwind CSS, and npm. MySQL and Prisma are planned for later backend work.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000 for the English landing page or http://localhost:3000/bn for Bengali. The language menu keeps the current page and remembers the selection. The temporary interactive design system remains available directly at http://localhost:3000/design-system. Login, registration, verification, recovery, and reset pages are frontend demonstrations.

## Development demo access

While `npm run dev` is running, open `/dashboard` or `/bn/dashboard` directly. The legacy `/demo` URLs redirect to the matching dashboard. The login page also shows a **Development Demo Access** link. The development-only `useDemoUser` hook provides the centralized fictional user from `src/mocks/demoUser.js` to future application pages; those pages can remain directly reachable without repeated login. Dashboard, notifications, planned-module previews, and the demo redirect return 404 under `npm run start` after a production build; the demo link is absent.

For the separate mock sign-in flow, use `demo@example.com` and any password of at least 8 characters. Registration proceeds to a six-digit verification demo; any six digits except `000000` demonstrate success. Recovery and reset are likewise simulated. No account, email, token, real UID, or session is created; form entries are not saved. The registration terms/privacy note is a draft demonstration, not a finalized policy. Future real authentication must use server-side identity and authorization and must never grant the demo user access to protected data.

On Windows with a restricted PowerShell script policy, use `npm.cmd` instead of `npm`. This workspace was validated with Node 24.18.0 and npm 11.16.0.

## Before development

Read [docs/OVERVIEW.md](docs/OVERVIEW.md), [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/TESTING.md](docs/TESTING.md), and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) before changing architecture, setup, testing, translations, or UI. Shared UI lives in src/components; feature implementation lives in src/features. Use @/ imports and JavaScript only.

## Validate changes

```sh
npm run lint
npm run build
```

For a production preview after building, run `npm start`.

Optional browser verification uses an installed Chrome browser and a small external playwright-core driver; it adds no project dependency or downloaded browser. On Windows PowerShell:

```powershell
npm.cmd install --prefix "$env:TEMP\familytree-browser-qa" --no-save --package-lock=false playwright-core
$env:PLAYWRIGHT_MODULE = "$env:TEMP\familytree-browser-qa\node_modules\playwright-core"
node scripts/verify-design-system.cjs
node scripts/verify-landing.cjs
node scripts/verify-localization.cjs
node scripts/verify-auth.cjs
node scripts/verify-dashboard.cjs
```

Start the dev server first. Set `PREVIEW_URL` to change the URL and `CHROME_PATH` for another Chrome installation. The scripts write results and screenshots to ignored `.next/*-qa` directories. They check themes, languages, links, and interactions at 320, 375, 768, 1024, and 1440px.

## Manual preview checklist

- On the landing page, check the family illustration, section anchors, mobile menu, Get Started and Login links, and theme switcher at mobile and desktop widths.
- Try the five authentication pages in both languages, including invalid forms, password visibility, OTP paste/navigation, recovery confirmation, reset states, and development demo access.
- Switch Light/Dark/System, reload, and change the OS appearance while System is selected.
- Tab through controls. Confirm visible focus, menu arrow-key behavior, dialog focus trapping, Escape dismissal, and focus return.
- Submit an empty form, then valid fictional values; check labels, error text, and focus.
- Exercise select, checkbox, radio, switch, search/reset, loading, progress, retry, toast, popover, sheet, and confirmation controls.
- Preview all three layouts. Collapse the sidebar, open the tablet drawer, and open mobile More.
- Check English and long Bengali text in both themes at the five target widths and at 200% zoom; look for clipped text or horizontal page scrolling.
- Check reduced-motion mode and a screen reader. Inspect the browser console.

See [validation evidence](docs/DESIGN_SYSTEM_VALIDATION.md) for the executed results and remaining limitations.

## Preview scope

All family content is fictional. This work provides reusable UI/layout foundations, frontend-only authentication demonstrations, and a development dashboard/notification preview, without real authentication, backend APIs, or functional family modules. No database or Git/GitHub setup is included.

**Remove or access-restrict /design-system before public production deployment.** Noindex metadata alone does not restrict access.

