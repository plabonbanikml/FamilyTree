# Localization

FamilyTree supports English (`en`) and Bengali (`bn`) with `next-intl`. English is the default and keeps unprefixed URLs such as `/login`; Bengali uses `/bn/login`. The `NEXT_LOCALE` cookie remembers a visitor's selection. The language switcher keeps the current route, query string, and section anchor.

## Where things live

- `messages/en.json` and `messages/bn.json` contain all application translation keys.
- `src/i18n/routing.js` defines supported locales, URL prefixes, and the locale cookie.
- `src/i18n/navigation.js` exports locale-aware `Link`, `redirect`, `usePathname`, `useRouter`, and `getPathname`.
- `src/i18n/request.js` loads messages and defines the default time zone and shared date, time, and number formats.
- `src/proxy.js` routes requests to `src/app/[locale]`. The locale layout supplies messages and sets `<html lang>`.
- `src/components/shared/LanguageSwitcher.jsx` is the reusable language menu.

## Translate a component

Add matching keys to **both** message files, then use a namespace. Keep the same key structure and interpolation variables in both languages.

```jsx
import {useTranslations} from 'next-intl';

export function ExampleHeading() {
  const t = useTranslations('Example');
  return <h2>{t('heading')}</h2>;
}
```

For Server Components that need async work or metadata, use `getTranslations` from `next-intl/server`. Keep page metadata translated too. Do not hardcode text in labels, placeholders, alt text, aria labels, toasts, loading/empty/error states, or navigation. Keep the `FamilyTree` brand name unchanged. Write natural Bengali that fits narrow screens.

Use the shared navigation wrapper for internal routes:

```jsx
import {Link} from '@/i18n/navigation';

<Link href="/register">Get started</Link>
```

Translate the link label as well. The wrapper adds `/bn` when needed and keeps English URLs unprefixed. For language changes, use `LanguageSwitcher`; it preserves the current query string and hash. When adding a route, place it under `src/app/[locale]` so both locales resolve.

## Dates, times, numbers, and mixed-language content

Use `useFormatter` in components or `getFormatter` on the server. Shared formats (`short`, `time`, `standard`) and the `Asia/Dhaka` time zone are defined in `src/i18n/request.js`.

```jsx
import {useFormatter} from 'next-intl';

const format = useFormatter();
format.dateTime(new Date(), 'short');
format.number(1234.5, 'standard');
```

Keep names, messages, and other user-generated content in their original language. Mark a phrase whose language differs from the page with `lang="en"` or `lang="bn"` when known. Bengali pages use the bundled Noto Sans Bengali font and appropriate line height through the document language attribute. Preserve Light, Dark, and System themes in both locales.

The `/design-system` route is an internal developer showcase and retains its existing English sample content. Its controls and layout continue to work in both locale routes; translate new production UI rather than using showcase sample copy.
