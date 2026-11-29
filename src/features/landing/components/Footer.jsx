import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Brand } from "@/components/shared/Brand";
import { PUBLIC_NAVIGATION } from "@/config/navigation";

const footerLinkClass = "inline-flex min-h-11 items-center text-nav text-muted-foreground hover:text-primary";

export function Footer() {
  const t = useTranslations("Landing.footer");
  const nav = useTranslations("Navigation");
  const common = useTranslations("Common");
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto grid max-w-[var(--content-max-width)] gap-10 px-4 py-12 md:grid-cols-[minmax(0,1.5fr)_1fr_1fr] md:px-6 lg:px-8">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-4 text-nav text-muted-foreground">{t("description")}</p>
        </div>
        <nav aria-label={t("sections")}>
          <h2 className="text-nav font-semibold">{t("explore")}</h2>
          <div className="mt-2 flex flex-col">
            {PUBLIC_NAVIGATION.map(({ href, key }) => <Link key={href} href={href} className={footerLinkClass}>{nav(key)}</Link>)}
          </div>
        </nav>
        <nav aria-label={t("accountNavigation")}>
          <h2 className="text-nav font-semibold">{t("account")}</h2>
          <div className="mt-2 flex flex-col">
            <Link href="/login" className={footerLinkClass}>{common("login")}</Link>
            <Link href="/register" className={footerLinkClass}>{common("getStarted")}</Link>
          </div>
        </nav>
      </div>
      <div className="mx-auto flex max-w-[var(--content-max-width)] flex-wrap justify-between gap-3 border-t px-4 py-5 text-caption text-muted-foreground md:px-6 lg:px-8">
        <p>{t("course")}</p>
        <p>{t("draft")}</p>
      </div>
    </footer>
  );
}
