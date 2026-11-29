import { SectionHeader } from "@/components/shared/SectionHeader";
import { STEPS } from "@/features/landing/content";
import { useFormatter, useTranslations } from "next-intl";

export function HowItWorksSection() {
  const t = useTranslations("Landing.steps");
  const format = useFormatter();
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-8 bg-secondary-surface">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-4 text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
          <SectionHeader
            id="how-it-works-title"
            title={t("title")}
            description={t("description")}
          />
        </div>
        <ol className="mt-10 grid gap-4 md:grid-cols-3 md:gap-0">
          {STEPS.map(({ number, key }, index) => (
            <li key={number} className={`relative rounded-xl border bg-card p-5 sm:p-6 ${index === 1 ? "md:mx-3" : ""}`}>
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground text-caption font-semibold">{format.number(number, { minimumIntegerDigits: 2, useGrouping: false })}</span>
              <h3 className="mt-4 text-card-heading font-semibold">{t(`${key}Title`)}</h3>
              <p className="mt-2 max-w-sm text-muted-foreground">{t(`${key}Description`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
