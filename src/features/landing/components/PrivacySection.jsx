import { LockKeyhole, UserRoundCheck, UsersRound } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useTranslations } from "next-intl";

const PRINCIPLES = [
  { icon: UserRoundCheck, key: "consent" },
  { icon: UsersRound, key: "control" },
  { icon: LockKeyhole, key: "boundaries" },
];

export function PrivacySection() {
  const t = useTranslations("Landing.privacy");
  return (
    <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-8 bg-background">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-4 text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
          <SectionHeader
            id="privacy-title"
            title={t("title")}
            description={t("description")}
          />
          <p className="mt-5 text-caption text-muted-foreground">
            {t("note")}
          </p>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {PRINCIPLES.map(({ icon: Icon, key }) => (
            <div key={key} className="rounded-lg border bg-surface p-4 sm:p-5">
              <span className="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div><h3 className="mt-4 text-card-heading font-semibold">{t(`${key}Title`)}</h3><p className="mt-2 text-nav text-muted-foreground">{t(`${key}Description`)}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
