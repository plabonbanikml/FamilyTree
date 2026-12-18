# FamilyTree — Modern Heirloom

The UI foundation for CSE3422 Software Engineering Lab. Five developers work with Scrumban on a frontend-first draft. This document is the shared reference before UI changes.

## GD-01 · Identity

FamilyTree is a modern private family platform: warm, elegant, minimal, accessible, spacious, and professional. Favor a family overview and modular content. Social Feed is one future module.

Aim roughly for 80% neutrals, 15% plum, and 5% antique gold. This is visual guidance, not a measurement requirement. Avoid social-network imitation, generic admin layouts, excessive gradients, glass effects, glowing decoration, heavy shadows, and decorative fonts.

## GD-02 · Semantic color system

The source of truth is `src/app/globals.css`. Tailwind v4 uses `@theme inline` for semantic color utilities and `@custom-variant dark` for class-based dark mode. Keep the existing Turbopack CSS integration; do not add a second Tailwind pipeline.

| Token                                                                    | Light     | Dark      |
| ------------------------------------------------------------------------ | --------- | --------- |
| background                                                               | #FAF8F5   | #18141C   |
| surface / card / popover                                                 | #FFFFFF   | #241E29   |
| secondary-surface / secondary / muted                                    | #F3F0EC   | #302837   |
| foreground / card-foreground / popover-foreground / secondary-foreground | #26212A   | #EDE5F1   |
| muted-foreground                                                         | #655E68   | #B8AFBF   |
| border                                                                   | #E5E0DC   | #403647   |
| primary                                                                  | #67466F   | #C4A4D0   |
| primary-hover                                                            | #513556   | #D4B9DE   |
| primary-active                                                           | #422A47   | #E3CCE9   |
| primary-foreground                                                       | #FFFFFF   | #18141C   |
| primary-soft / accent                                                    | #F2EAF4   | #382C40   |
| accent-foreground                                                        | #513556   | #D4B9DE   |
| brand-accent                                                             | #C49A6C   | #C49A6C   |
| brand-accent-foreground                                                  | #79552D   | #E5BF91   |
| brand-accent-soft                                                        | #FAF0E2   | #352B21   |
| hover                                                                    | #EBE4ED   | #44364D   |
| active                                                                   | #E1D5E6   | #51405D   |
| input                                                                    | #8D818E   | #8E7E98   |
| disabled                                                                 | #EAE6E2   | #332D38   |
| disabled-foreground                                                      | #726A76   | #A69AAC   |
| destructive-hover                                                        | #991B1B   | #FDBBBB   |
| destructive-active                                                       | #7F1D1D   | #FED1D1   |
| overlay                                                                  | #18141C99 | #100D14B3 |

Gold is decorative. The approved light gold text color is named `brand-accent-foreground` so it stays separate from shadcn's interactive `accent-foreground`. Dark gold text uses a lighter #E5BF91 on a dark warm #352B21 surface. Never substitute raw gold for body text or interaction focus.

### Status pairs

Use `text-success bg-success-soft` (and equivalent status names) for soft status surfaces. Use `bg-success text-success-foreground` for filled status surfaces.

| Status      | Light color / soft / on-filled | Dark color / soft / on-filled |
| ----------- | ------------------------------ | ----------------------------- |
| success     | #166534 / #EDF7EF / #FFFFFF    | #86EFAC / #193525 / #14251B   |
| danger      | #B91C1C / #FEF0EF / #FFFFFF    | #FCA5A5 / #402326 / #32191D   |
| emergency   | Same as danger                 | Same as danger                |
| warning     | #92400E / #FFF4DD / #FFFFFF    | #FCD38A / #3A2C1C / #2C2014   |
| information | #1D4ED8 / #EEF3FF / #FFFFFF    | #A5C8FF / #202E48 / #172238   |

`destructive` aliases danger; `destructive-foreground` aliases danger-foreground. Emergency remains a distinct semantic name even though its current colors match danger. StatusBadge adds icons and text so color is never the only signal.

`ring` and `focus` alias primary. The subtle approved border is for surface separation; the stronger input token identifies controls at 3:1 or better against their surface. Sidebar maps to surface, foreground, primary, accent, border, and ring through the standard `sidebar-*` tokens.

Use semantic classes such as `bg-background`, `bg-card`, `text-muted-foreground`, `border-input`, and `focus-visible:outline-ring`. Theme-dependent hex values belong only in the central stylesheet or palette documentation.

## GD-03 · Typography

English uses system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, Noto Sans Bengali Variable, sans-serif. No English webfont is required.

`@fontsource-variable/noto-sans-bengali` bundles licensed variable WOFF2 font files with the application. CSS imports the package stylesheet, uses font-display swap, and loads glyph subsets as needed. There are no runtime font-provider requests. The package includes its OFL license. Mark Bangla content `lang="bn"`; it selects Noto Sans Bengali and 1.7 line height. The root `lang` attribute follows the active locale (`en` or `bn`).

| Role                    | Utility           | Size at standard root | Weight / line height |
| ----------------------- | ----------------- | --------------------- | -------------------- |
| Hero                    | text-hero         | responsive 32–48px    | 700 / 1.25           |
| Page                    | text-page         | responsive 24–28px    | 700 / 1.25           |
| Section                 | text-section      | responsive 20–22px    | 600 / 1.25           |
| Card                    | text-card-heading | 18px                  | 600 / 1.25           |
| Body, post, chat, input | text-body         | 16px                  | 400 / 1.5            |
| Navigation              | text-nav          | 15px                  | 500 / 1.5            |
| Button                  | text-nav          | 15px                  | 600 / 1.5            |
| Caption                 | text-caption      | 13px                  | 400 / 1.5            |
| Timestamp               | text-timestamp    | 12px                  | 400 / 1.5            |

Use rem units and weights 400, 500, 600, or 700. Bengali headings use 1.5 line height. Do not add negative tracking, fixed text-height containers, or truncate important long Bangla content. `text-card-heading` avoids colliding with the `text-card` color utility. The shared class merger knows the custom text-size names.

## GD-04 · Themes

`Providers.jsx` wraps the root with next-themes and Radix TooltipProvider, and mounts one Sonner Toaster.

- Modes: Light, Dark, System; default System.
- Persistence key: `familytree-theme` in localStorage.
- Theme attribute: class on html, with Tailwind dark variant matching it.
- next-themes applies the preference before hydration and listens for OS changes.
- Root `suppressHydrationWarning` is limited to html.
- ThemeSwitcher uses a stable server snapshot, then reads the actual selection after hydration.
- Browser color-scheme matches the selected theme; appearance works before authentication.

Reuse ThemeSwitcher in future Settings > Appearance and navbar user menus. No Settings feature is included here. If a Content Security Policy is introduced, review the theme initialization script and nonce handling.

## GD-05 · Components

`components.json` configures shadcn new-york, Radix, JavaScript (`tsx: false`), CSS variables, Lucide, and @/ aliases. The official CLI generated only the 24 requested primitive files. They are owned application source and are customized to Modern Heirloom. Review registry updates carefully; do not overwrite approved tokens or customizations blindly.

| Group      | Files in src/components/ui                                    |
| ---------- | ------------------------------------------------------------- |
| Basic      | button, card, avatar, badge, separator                        |
| Forms      | input, textarea, label, checkbox, radio-group, select, switch |
| Overlays   | dialog, alert-dialog, sheet, dropdown-menu, popover, tooltip  |
| Navigation | tabs, breadcrumb                                              |
| Feedback   | alert, skeleton, progress, sonner                             |

Button supports primary/default, secondary, outline, ghost, destructive, link; default/sm/lg/icon sizes; disabled and loading states. Use a native button for actions and `asChild` with Next Link for navigation. Loading keeps the label, adds a spinner, sets aria-busy, and disables a native button. Links should navigate to available destinations; do not use disabled links as action controls.

Use Card subcomponents for structure; put an appropriately ranked heading inside CardTitle. Avatar images require alt text; decorative initials alongside an already visible name may be hidden from assistive technology.

Inputs must have labels. Associate help/error text through aria-describedby, set aria-invalid for errors, and focus the first invalid field on submission. Demo validation is client-only and is not backend validation. Pair small checkbox/radio/switch visuals with their full 44px label rows.

Dialog, AlertDialog, Sheet, Select, menus, Tabs, Popover, and Tooltip retain Radix keyboard behavior. Provide every dialog/sheet with a title and description. ConfirmDialog focuses Cancel initially. Keep confirmations explicit and use destructive variants only for destructive intent.

Shared components:

- PageHeader: title, description, optional eyebrow/actions.
- SectionHeader: title, description, id, optional actions.
- EmptyState: title, description, icon, optional action.
- ErrorState: error message and optional retry callback.
- LoadingState: live status, spinner, optional skeleton.
- ConfirmDialog: trigger, title, description, confirm label/callback, optional controlled state/destructive intent.
- SearchInput: label, controlled value/onChange, optional onClear.
- StatusBadge: success, danger, emergency, warning, information.
- ThemeSwitcher: full or compact appearance menu.
- Brand and Providers: shared identity and application providers.

Keep business logic in features. Add advanced components such as Calendar, Table, Command, Scroll Area, and Accordion only when a real task requires them.

## GD-06 · Layout and navigation

- PublicLayout: public navigation and flexible content; no application sidebar.
- AuthLayout: focused centered container for the frontend authentication demonstrations.
- AppShell uses the approved Hybrid Navigation Architecture for development application pages. The desktop sidebar holds the FamilyTree brand and categorized Family Space, Connections, Care & Support, and Legacy links; Settings stays at the bottom. It is 256px expanded and 72px collapsed.
- The desktop topbar has the sidebar toggle, page search, unread Messages shortcut, notification panel, and profile menu. Appearance and language choices live in the profile menu. Search navigates among demo pages and planned modules; it does not search family content.
- The mobile topbar has FamilyTree branding, search, notifications, and profile. The bottom navigation provides Home, Care, Chat, Emergency, and More. The tablet drawer and collapsed sidebar remain keyboard accessible.
- Notification state is shared by the panel, history page, and dashboard within the development application layout. Reading an item does not complete its pending action.
- Unfinished modules open clearly labeled development previews. The application layout, previews, dashboard, and notifications are unavailable in production until real authentication and authorization are implemented.
- `src/config/navigation.js` is the central application and public navigation configuration. `AppShell preview` remains embedded in the design-system showcase.

| Dimension                         | Token / value                             |
| --------------------------------- | ----------------------------------------- |
| Topbar                            | --topbar-height / 4rem (64px) minimum     |
| Sidebar expanded                  | --sidebar-width / 16rem (256px)           |
| Sidebar collapsed                 | --sidebar-collapsed-width / 4.5rem (72px) |
| Standard maximum                  | --content-max-width / 90rem (1440px)      |
| Mobile / tablet / desktop padding | --content-padding / 1rem / 1.5rem / 2rem  |

Normal AppShell reserves content space for the fixed bottom navigation and safe-area insets. The showcase preview keeps its navigation in flow. Do not force a three-column social-feed layout.

## GD-07 · Spacing and shape

The base is 0.25rem. Prefer the approved steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px expressed as rem. Use consistent gaps/padding rather than one-off pixel adjustments.

Radius tokens: button/input/dropdown 0.5rem, card 0.75rem, modal 1rem, avatar full. Tailwind rounded-md/lg/xl map to those values. Ordinary controls have a 2.75rem (44px) minimum target; larger controls may use 48px. Small checkbox/radio/switch visuals have enlarged hit areas and should retain their full row labels. Reserve full rounding for avatars, switches, and progress indicators.

## GD-08 · Elevation

`--elevation-none/small/medium/large` map to no shadow and soft card/menu/modal elevations. Ordinary cards use borders with no shadow. Dark mode uses weaker shadows plus surface and border separation.

Stack order: base 0; sticky navigation 20; dropdowns 30; modal overlay 40; dialog/sheet 50; floating children of modal content and tooltips 60; toast 70. Values live in `--z-*` tokens. This extra floating layer keeps a select or menu inside a modal usable.

## GD-09 · Motion

Use CSS and Tailwind only; no animation library. Duration tokens are fast 150ms, normal 200ms, slow 250ms. Use short color transitions, subtle overlay entry fades, and a sidebar width transition. Spinners/skeletons communicate actual or explicitly demonstrated loading; do not add artificial waiting.

A global prefers-reduced-motion rule reduces animation and transition duration to near zero. Never add bounce, parallax, or nonessential movement.

## GD-10 · Responsive behavior

Mobile first. Default Tailwind breakpoints are retained: sm 640, md 768, lg 1024, xl 1280, 2xl 1536px. Flexible grids, min-width: 0 containers, wrapping controls, rem-based typography, scrollable modal bodies, and viewport-bounded popovers protect small screens and zoom.

Verify 320, 375, 768, 1024, and 1440px in both themes. Test long Bangla content and browser text scaling. Intentional future canvas/table overflow must be contained within that component, not the document.

## GD-11 · Icons and accessibility

Use lucide-react outline icons for interface controls. The FamilyTree brand logo uses the bundled `public/icons/familytree.svg` in the favicon and shared Brand component. Small/default/large interface icon sizes are 1/1.25/1.5rem (16/20/24px); stroke is 1.75. Hide decorative icons with aria-hidden; label every icon-only control. Do not use emojis as UI icons.

Target WCAG 2.2 AA: 4.5:1 for normal text, 3:1 for qualifying large text and relevant non-text boundaries. Visible focus, semantic headings, skip navigation, keyboard interaction, accessible errors, dialog focus trapping/return, and reduced motion are required. Status icons and labels supplement color.

The browser verification script checks selected token pairs in both themes, responsive overflow, theme changes, local font loading, and representative interactions. These checks do not establish full WCAG compliance. Screen-reader, forced-colors, cross-browser, and complete user-flow audits remain necessary.

## GD-12 · Temporary showcase

Visit `/design-system` directly after `npm run dev`. The public landing page does not link to this development preview. The preview demonstrates identity, colors, themes, English/Bengali type, primitives, states, forms, overlays, icons, spacing, elevation, and three layout foundations with fictional data.

The preview has noindex/nofollow metadata. **Remove or access-restrict it before public production deployment.** Robots metadata is not access control.

## Team conventions and customization

Keep Next.js routing/layouts in src/app and this preview's implementation in src/features/design-system. Custom components are PascalCase.jsx; shadcn primitive filenames are lowercase.jsx. Special Next files stay page.js/layout.js/route.js. Folders are kebab-case; hooks/functions/variables use camelCase; constants use UPPER_SNAKE_CASE. Use @/ imports.

Read the existing implementation, reuse components, and change the centralized token when a system-wide change is intended. Preserve both themes, approved brand values, text sizing, responsive behavior, and keyboard support. Review modified components in the preview, run lint/build, and report the files and validation evidence. Keep feature and backend changes within their assigned scope.

## Localization

FamilyTree uses `next-intl` for English (`en`) and Bengali (`bn`). English is unprefixed, such as `/login`; Bengali uses `/bn/login`. The `NEXT_LOCALE` cookie remembers the selection. `src/i18n/routing.js` defines locale routes, `src/i18n/navigation.js` exports locale-aware links and navigation, and `src/i18n/request.js` defines shared formats and the `Asia/Dhaka` time zone.

Add each new user-facing key to both `messages/en.json` and `messages/bn.json`, with matching interpolation variables. Translate labels, placeholders, alt text, aria labels, metadata, toasts, and loading/empty/error states. Use `useTranslations` in client components and `getTranslations` from `next-intl/server` for server work. Use `Link` and navigation helpers from `@/i18n/navigation`; keep routes under `src/app/[locale]` and preserve query strings and section anchors when switching languages.

Use `useFormatter` or server-side `getFormatter` for dates, times, and numbers. Keep names, posts, and other user-generated content in their original language, and set `lang="en"` or `lang="bn"` on content whose language differs from the page when known. The bundled Noto Sans Bengali font supports Bengali UI. Preserve Light, Dark, and System themes in both locales.

## Reference documentation

- [shadcn manual setup](https://ui.shadcn.com/docs/installation/manual)
- [next-themes setup and hydration guidance](https://github.com/pacocoursey/next-themes)
- Installed Radix, Tailwind, and font package source and metadata are the version-specific implementation references.

