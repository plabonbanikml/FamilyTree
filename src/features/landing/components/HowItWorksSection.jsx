"use client";

import Image from "next/image";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { STEPS } from "@/features/landing/content";
import { Reveal } from "@/features/landing/components/Reveal";

export function HowItWorksSection() {
  const t = useTranslations("Landing.steps");
  const format = useFormatter();

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-8 border-y bg-secondary-surface/65"
    >
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14">
          <Reveal>
            <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-brand-accent-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
              {t("eyebrow")}
            </p>
            <h2
              id="how-it-works-title"
              className="text-[clamp(1.75rem,3.2vw,2.35rem)] leading-[1.2] font-bold text-foreground"
            >
              {t("title")}
            </h2>
            <p className="mt-3 max-w-xl text-body text-muted-foreground">
              {t("description")}
            </p>

            <ol className="mt-8 space-y-6">
              {STEPS.map(({ number, key }) => (
                <li
                  key={number}
                  className="flex items-start gap-4 border-t border-border/80 pt-5 first:border-t-0 first:pt-0"
                >
                  <span className="mt-0.5 text-[1.5rem] leading-none font-bold text-brand-accent-foreground">
                    {format.number(number, {
                      minimumIntegerDigits: 2,
                      useGrouping: false,
                    })}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-card-heading font-semibold text-foreground">
                      {t(`${key}Title`)}
                    </h3>
                    <p className="mt-1 text-nav leading-relaxed text-muted-foreground">
                      {t(`${key}Description`)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={120} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-caption font-semibold text-primary">
                <Sparkles
                  aria-hidden="true"
                  className="size-4 text-brand-accent-foreground"
                />
                {t("previewTitle")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-timestamp font-semibold text-success">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {t("selfHostedBadge")}
              </span>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-card shadow-md">
              <Image
                src="/images/editorial/multigen-garden.avif"
                alt={t("previewTitle")}
                fill
                sizes="(min-width: 1024px) 52vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-4 text-white">
                <p className="text-caption font-semibold">{t("previewCaption")}</p>
              </div>
            </div>
            <p className="text-caption text-muted-foreground">
              {t("previewSubtitle")}
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
