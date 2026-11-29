import { HeartHandshake, MessageCircleHeart, NotebookTabs } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useTranslations } from "next-intl";

const PILLARS = [
  { icon: HeartHandshake, key: "people" },
  { icon: MessageCircleHeart, key: "moments" },
  { icon: NotebookTabs, key: "care" },
];

export function IntroductionSection() {
  const t = useTranslations("Landing.intro");
  return (
    <section id="introduction" aria-labelledby="introduction-title" className="scroll-mt-8">
      <div className="mx-auto grid max-w-[var(--content-max-width)] gap-8 px-4 py-16 md:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:px-8 lg:py-20">
        <div>
          <p className="mb-4 text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
          <SectionHeader
            id="introduction-title"
            title={t("title")}
            description={t("description")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {PILLARS.map(({ icon: Icon, key }) => (
            <div key={key} className="flex gap-4 rounded-lg border bg-surface p-4 sm:p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div><h3 className="text-card-heading font-semibold">{t(`${key}Title`)}</h3><p className="mt-1 text-nav text-muted-foreground">{t(`${key}Description`)}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
