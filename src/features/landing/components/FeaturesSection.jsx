import { SectionHeader } from "@/components/shared/SectionHeader";
import { Card, CardContent } from "@/components/ui/card";
import { FEATURES } from "@/features/landing/content";
import { useTranslations } from "next-intl";

export function FeaturesSection() {
  const t = useTranslations("Landing.features");
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-8 bg-background">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-14">
          <p className="mb-4 text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
          <SectionHeader
            id="features-title"
            title={t("title")}
            description={t("description")}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {FEATURES.map(({ key, icon: Icon }, index) => (
            <Card key={key} className={`h-full gap-0 border bg-card py-0 shadow-none ${index === 0 ? "sm:col-span-2" : ""}`}>
              <CardContent className="flex h-full flex-col p-5 sm:p-6 lg:p-7">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <div className="mt-6">
                  <h3 className="text-card-heading font-semibold">{t(`${key}Title`)}</h3>
                  <p className="mt-2 max-w-md text-nav text-muted-foreground">{t(`${key}Description`)}</p>
                </div>
                <p className="mt-5 inline-flex items-center gap-2 text-caption font-medium text-muted-foreground"><span aria-hidden="true" className="size-2 rounded-full bg-brand-accent" />{t("planned")}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
