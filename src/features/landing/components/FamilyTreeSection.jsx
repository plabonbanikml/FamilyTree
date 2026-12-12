import { useTranslations } from "next-intl";
import { FamilyTreeIllustration } from "@/features/landing/components/FamilyTreeIllustration";
import { Reveal } from "@/features/landing/components/Reveal";

export function FamilyTreeSection() {
  const t = useTranslations("Landing.treeSection");
  return (
    <section id="family-tree-preview" aria-labelledby="family-tree-preview-title" className="scroll-mt-8 bg-background">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <Reveal className="mx-auto mb-10 max-w-3xl text-center">
          <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-brand-accent-foreground">
            <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
            {t("eyebrow")}
            <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
          </p>
          <h2 id="family-tree-preview-title" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.2] font-bold text-foreground">
            {t("title")}
          </h2>
          <p className="mt-3 text-body text-muted-foreground">
            {t("description")}
          </p>
        </Reveal>

        <Reveal delay={120} className="mx-auto w-full max-w-6xl">
          <FamilyTreeIllustration />
        </Reveal>
      </div>
    </section>
  );
}
