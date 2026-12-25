
## Stack and stage

- Use Next.js App Router, JavaScript with incremental TypeScript support (`tsconfig.json`: `allowJs: true`, `strict: true`), Tailwind CSS, and npm.
- MySQL, Prisma, and Better Auth already support some API paths. Extend backend or database integration only when that work is assigned; inspect current contracts first.
- Use fictional mock data for development previews. Keep secrets, private SQL dumps, and session data out of Git.

## Architecture

- Use feature-based modules without adding unnecessary architectural layers.
- Keep routes and layouts in `src/app`, feature-specific code in `src/features`, reusable UI in `src/components/ui`, shared layouts in `src/components/layout`, shared infrastructure in `src/lib`, and mock data in `src/mocks`.
- Keep the existing `src` and `public` folder structure. Use `@/` absolute imports.
- Reuse existing components and utilities; keep files focused and avoid duplicate code.
- Keep business rules with their owning feature. Treat Authentication, Dashboard, Profile, Settings, Notifications, Landing Page, Localization, and Design System as supporting capabilities; the eight business modules are Interactive Family Tree, Family Social & Communication, Event Management, AfterLife Death Vault & Digital Legacy, Family Management, Family Health & Care Management, Digital Memorial, and Emergency Bridge. Emergency Feed belongs to Family Social & Communication; it is distinct from Emergency Bridge.
- Keep `src/app` focused on routes, layouts, metadata, loading/error boundaries, and feature composition. Do not place business workflows or data-access logic in route files.
- A feature may use its own implementation files. Do not deep-import another feature's private components, context, hooks, utilities, or server code. Preserve existing cross-feature imports until their approved migration is planned; document and test each exception before changing it. Do not introduce circular dependencies.
- Use documented, narrow public interfaces when features need to collaborate. Keep client-safe exports separate from server-only exports; client components must never import Prisma, secrets, or server-only modules.
- Keep `src/components/ui` domain-independent. Shared components in `src/components/shared` and `src/components/layout` must not own feature business rules. Put pure business rules in the owning feature and keep them independent of React and browser APIs where practical.
- Add feature subfolders such as `hooks`, `context`, `domain`, `validations`, `server`, or `tests` only when the feature needs them. Do not add service, repository, controller, adapter, or identical layer structures without a concrete security, testing, transaction, or maintenance benefit.
- Treat `src/mocks` as fictional development/test data, never as production data or authorization. Keep development demo access separate from future server-validated identity and authorization. When real data is introduced, enforce authorization on the server for every protected read and write.
- Preserve all existing English and Bengali routes, locale-aware navigation, translation keys, date/number formatting, and original-language user content when changing routes or features.
- Before refactoring, inspect imports, route strings, translations, providers, mocks, and verification scripts. Make focused changes, avoid duplicate functionality, and run the relevant regression checks before and after the change. Do not claim checks passed unless they were run.
- In handoffs, report changed files, commands and actual results, unavailable checks, and unresolved risks.

## Code and naming

- Write readable, maintainable code with functional React components. Prefer Server Components; use Client Components only when needed.
- Use kebab-case for folders, PascalCase `.jsx` names for custom React components, lowercase `.jsx` filenames for shadcn primitives, camelCase for functions and variables, UPPER_SNAKE_CASE for constants, and `useSomething.js` for hooks.
- Preserve Next.js special filenames such as `page.js`, `layout.js`, and `route.js`.
- Avoid unnecessary dependencies and keep each file focused on one responsibility.

## UI and security

- Maintain a consistent design system with reusable components, responsive layouts, accessible interactions, and loading, empty, and error states.
- Prefer shared design tokens over hardcoded values when tokens exist.
- Never expose secrets or private user data. Keep sensitive logic server-side, validate inputs, enforce authorization on the server, and use fictional mock data.

## Workflow

- Inspect existing code before changing it. Before modifying Family Tree, Family Management, or related APIs, read `docs/FAMILY_TREE.md` and `docs/BACKEND.md` so completed workflows and invariants are preserved. Avoid unrelated edits and preserve existing functionality.
- Test each implemented feature; run `npm run lint` and `npm run build` before reporting completion.
- In handoffs, report modified files and validation results.

## Mandatory design rules

- Follow Modern Heirloom. Read `docs/DESIGN_SYSTEM.md` before UI work.
- Reuse existing primitives and shared components; avoid duplicate UI implementations.
- Use semantic design tokens from `src/app/globals.css`; do not hardcode theme-dependent colors.
- Preserve Light, Dark, and System modes, typography, spacing, accessibility, and responsive behavior.
- Use Lucide icons and the bundled Bengali font; label controls and retain keyboard/focus behavior.
- Avoid unrelated design changes. Test every implemented feature and its relevant states.
- Keep `/design-system` temporary: remove or restrict it before public production deployment.

## Mandatory localization rules

- Support English (`en`) and Bengali (`bn`) in every new user-facing UI string. Add each translation key to both `messages/en.json` and `messages/bn.json`; avoid hardcoded UI copy.
- Use `next-intl` translations and locale-aware links/navigation from `@/i18n/navigation`. English routes stay unprefixed; Bengali routes use `/bn`.
- Keep user-generated content in its original language. Use locale-aware date, time, and number formatting, and mark content in another language with the correct `lang` attribute.
- Read the localization section of `docs/DESIGN_SYSTEM.md` before adding or changing user-facing text.

## Authentication draft and development access

- Email registration and sign-in use Better Auth. Recovery and email verification flows are currently unavailable. Keep fictional demo data separate; never store passwords or OTPs in browser storage or treat a mock result as a real session.
- `useDemoUser` supplies a fictional user to future development pages. Keep those pages directly accessible during development without adding mock authorization guards. The `/demo` entry route and demo user must remain server-disabled outside `NODE_ENV=development`.
- Keep development demo access separate from real authentication. Protected APIs must validate server identity and resource authorization; never let the demo user access real or protected data. Email recovery and delivery need separate implementation.
- The registration agreement is a draft demonstration note, not finalized legal terms or a privacy policy.

## Development application preview

- Application pages remain under the development-gated route group. Some UI paths call authenticated database APIs, while unfinished controls remain local previews. Keep unfinished pages inaccessible outside development until production route authorization is complete.
- Use `src/config/navigation.js` for application navigation and `src/mocks/` only for fictional examples. Keep notification read state separate from action completion; no mock control should imply that a real family task was completed.
- Keep sensitive medical and legacy details out of notification previews. Label planned modules and actions clearly, and use the shared notification provider for badge, panel, history, and dashboard state.
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

