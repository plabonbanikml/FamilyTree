import { hasLocale } from "next-intl";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { Providers } from "@/components/shared/Providers";
import { routing } from "@/i18n/routing";
import { DemoUserProvider } from "@/features/auth/context/DemoUserContext";
import { BRAND_ICON_SRC } from "@/config/brand";
import "../globals.css";

export const metadata = {
  title: "FamilyTree",
  description: "A university Software Engineering Lab project.",
  icons: { icon: { url: BRAND_ICON_SRC, type: "image/svg+xml", sizes: "any" } },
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
          <Providers>
            <DemoUserProvider enabled={process.env.NODE_ENV === "development"}>
              {children}
            </DemoUserProvider>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
