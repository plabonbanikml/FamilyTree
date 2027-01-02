import { hasLocale } from "next-intl";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { Providers } from "@/components/shared/Providers";
import { routing } from "@/i18n/routing";
import {
  BRAND_FAVICON_SRC,
  BRAND_ICON_DARK_SRC,
  BRAND_ICON_LIGHT_SRC,
} from "@/config/brand";
import "../globals.css";

export const metadata = {
  title: "FamilyTree",
  description: "A university Software Engineering Lab project.",
  icons: {
    icon: [
      { url: BRAND_ICON_LIGHT_SRC, media: "(prefers-color-scheme: light)", type: "image/png" },
      { url: BRAND_ICON_DARK_SRC, media: "(prefers-color-scheme: dark)", type: "image/png" },
    ],
    apple: [{ url: BRAND_FAVICON_SRC, sizes: "192x192", type: "image/png" }],
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const messages = await getMessages({ locale });

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <a href="#main-content" className="skip-link">
          {messages.Common.skipToContent}
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
