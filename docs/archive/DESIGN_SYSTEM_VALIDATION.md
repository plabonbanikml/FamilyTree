# Design system implementation and validation

Historical note: This report records the original design-system foundation. The public homepage was subsequently replaced by the FamilyTree landing page; the design-system preview is now accessed directly at `/design-system`.

Validated on 2026-11-27 for the FamilyTree workspace. This is the Modern Heirloom global UI and layout foundation; no authentication, database, backend endpoints, or actual family features were added.

## Delivered

Central semantic tokens, Light/Dark/System themes, bundled Bengali typography, 24 requested shadcn/Radix primitive files, nine requested shared components plus Brand/Providers, six layout foundations, centralized navigation, and an interactive temporary /design-system route. The existing homepage retains its initialization message and links to the preview.

The original Next.js, ESLint, and import-alias configuration is preserved. components.json enables JavaScript generation. Updated team instructions retain their existing rules and add mandatory design guidance.

## Relevant structure

```text
AGENTS.md
README.md
components.json
docs/
  DESIGN_SYSTEM.md
  DESIGN_SYSTEM_VALIDATION.md
  DESIGN_SYSTEM_BROWSER_RESULTS.json
scripts/
  verify-design-system.cjs
public/
  icons/
    familytree.svg
    LICENSE-LUCIDE.txt
  images/
  logos/
src/
  app/
    globals.css
    layout.js
    page.js
    design-system/page.js
  components/
    ui/                 24 lowercase JSX primitive files
    shared/             11 custom/provider files
    layout/             6 layout files
  features/
    design-system/components/   9 preview files
  config/navigation.js
  lib/utils.js
  mocks/designSystem.js
  hooks/
  constants/
  utils/
```

## Changed files

Modified existing files: AGENTS.md, package.json, package-lock.json, src/app/globals.css, src/app/layout.js, src/app/page.js.

Created root/docs/validation files: components.json, README.md, this report, DESIGN_SYSTEM.md, DESIGN_SYSTEM_BROWSER_RESULTS.json, and scripts/verify-design-system.cjs.

Created UI files under src/components/ui: alert-dialog.jsx, alert.jsx, avatar.jsx, badge.jsx, breadcrumb.jsx, button.jsx, card.jsx, checkbox.jsx, dialog.jsx, dropdown-menu.jsx, input.jsx, label.jsx, popover.jsx, progress.jsx, radio-group.jsx, select.jsx, separator.jsx, sheet.jsx, skeleton.jsx, sonner.jsx, switch.jsx, tabs.jsx, textarea.jsx, tooltip.jsx.

Created shared files under src/components/shared: Brand.jsx, ConfirmDialog.jsx, EmptyState.jsx, ErrorState.jsx, LoadingState.jsx, PageHeader.jsx, Providers.jsx, SearchInput.jsx, SectionHeader.jsx, StatusBadge.jsx, ThemeSwitcher.jsx.

Created layout files under src/components/layout: AppShell.jsx, AuthLayout.jsx, MobileNavigation.jsx, PublicLayout.jsx, Sidebar.jsx, Topbar.jsx.

Created preview files under src/features/design-system/components: ControlsPreview.jsx, DesignSystemShowcase.jsx, FeedbackPreview.jsx, FoundationsPreview.jsx, LayoutPreview.jsx, OverlayPreview.jsx, PalettePreview.jsx, PreviewSection.jsx, TypographyPreview.jsx.

Other new files: src/app/design-system/page.js, src/config/navigation.js, src/lib/utils.js, src/mocks/designSystem.js, public/icons/familytree.svg, public/icons/LICENSE-LUCIDE.txt.

## Dependency versions

| Added runtime dependency               | Installed version | Purpose                           |
| -------------------------------------- | ----------------- | --------------------------------- |
| @fontsource-variable/noto-sans-bengali | 5.3.0             | Bundled Bengali WOFF2 assets      |
| class-variance-authority               | 0.7.1             | Primitive variants                |
| clsx                                   | 2.1.1             | Conditional classes               |
| lucide-react                           | 1.82.0            | Outline icons                     |
| next-themes                            | 0.4.6             | Persistent appearance/system mode |
| radix-ui                               | 1.8.1             | Requested accessible primitives   |
| sonner                                 | 2.0.8             | Toasts                            |
| tailwind-merge                         | 3.7.1             | Merge Tailwind classes            |

Existing versions: Next.js 16.4.6; React/React DOM 19.3.0; Tailwind CSS and @tailwindcss/turbopack 4.3.3; ESLint 9.39.5; eslint-config-next 16.4.6. The lockfile pins the installed tree.

shadcn CLI 4.23.1 generated only the requested primitives. It is not a runtime dependency. A redundant cn package from the registry was removed in favor of the shared helper. No animation library or test framework was added. Optional browser verification uses an external temporary playwright-core installation with existing Chrome.

## Executed checks

- npm.cmd run lint: passed.
- npm.cmd run build: passed; / and /design-system prerender successfully.
- Local development server: verified at http://localhost:3000. The existing project server was restarted to clear a stale stylesheet; the final browser run used the current files. Both routes served successfully.
- Automated headless Chrome: homepage navigation; Light/Dark/System; persistence after reload; live OS preference changes; no hydration/runtime console errors or failed resource requests in the tested flows.
- Responsive document width: passed at 320, 375, 768, 1024, and 1440px in both themes.
- Small-screen overlays: dialog, confirmation, sheet, and popover fit at 320px.
- Typography: local Bengali WOFF2 asset requests verified; Bengali heading leading and visible 18px card headings verified.
- Interactions: form errors/valid submission, first-invalid-field focus, select, checkbox, radio, switch, search/empty/reset, loading/disabled button, progress, retry/recovery, toast, menu, popover, and sheet.
- Keyboard: dialog focus trap and return, confirmation Cancel focus, keyboard menu selection, tooltip and visible focus outline.
- Layouts: all three preview tabs; sidebar collapse/expand; tablet drawer; mobile More menu.
- Reduced-motion transition override: passed.
- 200% root text scaling: passed without document overflow at 375 and 1440px. This is a text-scaling check, not a browser chrome zoom audit.

Raw results are retained in [DESIGN_SYSTEM_BROWSER_RESULTS.json](DESIGN_SYSTEM_BROWSER_RESULTS.json). The reusable script also writes screenshots and raw output to the ignored .next/design-system-qa directory.

Issues found and resolved during validation: typography/color utility name collision; missing icon request; unwrapped controls at enlarged text size; Bengali heading leading precedence; generated Progress missing its accessible numeric value.

## Accessibility evidence

50 selected contrast combinations passed in the automated browser (25 per theme). Text combinations were checked at 4.5:1; input borders and focus color against adjacent surfaces at 3:1.

| Representative pair           | Light ratio | Dark ratio |
| ----------------------------- | ----------- | ---------- |
| Foreground / background       | 14.86:1     | 14.78:1    |
| Muted text / background       | 5.91:1      | 8.59:1     |
| Primary foreground / primary  | 7.83:1      | 8.28:1     |
| Gold text / gold soft surface | 5.91:1      | 8.03:1     |
| Input boundary / surface      | 3.71:1      | 4.32:1     |
| Success / success soft        | 6.50:1      | 9.48:1     |
| Danger / danger soft          | 5.83:1      | 7.44:1     |

This is evidence for selected combinations and representative interactions, not a claim of full WCAG 2.2 AA compliance.

## GD traceability

All statuses below describe implementation scope. Verification is limited to the evidence stated.

| Decision                  | Status      | Relevant files                                                             | Evidence                                                         |
| ------------------------- | ----------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| GD-01 Identity            | Implemented | globals.css; DesignSystemShowcase.jsx; Brand.jsx                           | Light/dark visual review and preview                             |
| GD-02 Colors              | Implemented | src/app/globals.css; PalettePreview.jsx; StatusBadge.jsx                   | 50 contrast pairs; both-theme rendering                          |
| GD-03 Typography          | Implemented | globals.css; TypographyPreview.jsx; package.json                           | Bundled font requests; heading sizes/leading; text scaling       |
| GD-04 Themes              | Implemented | Providers.jsx; ThemeSwitcher.jsx; src/app/layout.js                        | Persistence, OS updates, hydration checks                        |
| GD-05 Components          | Implemented | components.json; src/components/ui; src/components/shared                  | Lint/build; form, state, overlay and keyboard interactions       |
| GD-06 Layouts             | Implemented | src/components/layout; src/config/navigation.js; LayoutPreview.jsx         | Tabs, sidebar, tablet drawer, mobile More                        |
| GD-07 Spacing/shape       | Implemented | globals.css; FoundationsPreview.jsx; ui/button.jsx                         | Token inspection; component and viewport rendering               |
| GD-08 Elevation           | Implemented | globals.css; dialog.jsx; dropdown-menu.jsx                                 | Token/stack inspection; overlay interactions                     |
| GD-09 Motion              | Implemented | globals.css; button.jsx; AppShell.jsx                                      | CSS-only transitions; reduced-motion check                       |
| GD-10 Responsive          | Implemented | globals.css; layout files; preview components                              | Ten viewport/theme combinations, small overlays, text scaling    |
| GD-11 Icons/accessibility | Implemented | shared components; UI primitives; globals.css                              | Lucide only; labels; focus/keyboard and selected contrast checks |
| GD-12 Showcase            | Implemented | src/app/design-system/page.js; src/features/design-system; src/app/page.js | Route/link and interactive demonstrations                        |

Paths without directories in this table refer to the relevant src/components, src/features/design-system/components, or src/app locations listed above.

## Limits and manual follow-up

No known failure remains in the executed checks. Automated browser coverage is Chrome on this Windows environment. Safari/Firefox, real mobile safe-area devices, browser UI zoom, forced-colors/high-contrast modes, screen readers, and a full accessibility audit were not verified.

Before accepting a new UI feature, use the README manual checklist: test both themes, keyboard-only interaction, long Bengali content, screen-reader announcements, target viewport widths, 200% browser zoom, reduced motion, and real device navigation/safe areas.

The design preview is intentionally public in local development and contains fictional data. Remove or access-restrict it and remove the homepage link before public production deployment; noindex is not access control. Future navigation is disabled, and authentication/backend/data persistence remain outside this task.
