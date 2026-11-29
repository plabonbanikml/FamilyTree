import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function CallToActionSection() {
  const t = useTranslations("Landing.closing");
  const common = useTranslations("Common");
  return (
    <section aria-labelledby="closing-title">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-20">
        <div className="rounded-xl border bg-primary-soft px-5 py-10 text-center sm:px-10 sm:py-14">
          <span aria-hidden="true" className="mx-auto mb-7 block h-1 w-12 bg-brand-accent" />
          <h2 id="closing-title" className="mx-auto max-w-[18ch] text-page font-bold text-foreground">
            {t("title")}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-muted-foreground">
            {t("description")}
          </p>
          <Button asChild size="lg" className="mt-8"><Link href="/register">{common("getStarted")}</Link></Button>
          <p className="mt-4 text-caption text-muted-foreground">{t("note")}</p>
        </div>
      </div>
    </section>
  );
}
