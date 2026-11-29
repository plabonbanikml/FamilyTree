import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FamilyTreeIllustration } from "@/features/landing/components/FamilyTreeIllustration";

export function HeroSection() {
  const t = useTranslations("Landing.hero");
  const common = useTranslations("Common");
  return (
    <section className="overflow-hidden bg-background text-foreground" aria-labelledby="hero-title">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-20 lg:pt-24">
        <div className="mx-auto max-w-5xl">
          <p className="mb-5 flex items-center justify-center gap-3 text-caption font-semibold text-brand-accent-foreground sm:mb-6">
            <span aria-hidden="true" className="h-px w-7 bg-brand-accent" />
            {t("eyebrow")}
            <span aria-hidden="true" className="h-px w-7 bg-brand-accent" />
          </p>
          <h1 id="hero-title" className="mx-auto max-w-[18ch] text-hero font-bold text-foreground">
            {t("headlineFirst")} <span className="block">{t("headlineSecond")}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-body text-muted-foreground sm:mt-6 sm:text-[1.125rem]">
            {t("description")}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 min-[380px]:flex-row sm:mt-8">
            <Button asChild size="lg"><Link href="/register">{common("getStarted")}</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/#features">{t("exploreFeatures")}</Link></Button>
          </div>
          <p className="mx-auto mt-4 max-w-lg text-caption text-muted-foreground">
            {t("note")}
          </p>
        </div>
        <div className="mx-auto mt-10 w-full max-w-6xl sm:mt-14 lg:mt-16">
          <FamilyTreeIllustration />
        </div>
      </div>
    </section>
  );
}
