"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FEATURES } from "@/features/landing/content";
import { Reveal } from "@/features/landing/components/Reveal";

const AUTO_CYCLE_MS = 4500;

export function FeaturesSection() {
  const t = useTranslations("Landing.features");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const activeFeature = FEATURES[selectedIndex] || FEATURES[0];
  const ActiveIcon = activeFeature.icon;

  useEffect(() => {
    if (paused || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setSelectedIndex((current) => (current + 1) % FEATURES.length);
    }, AUTO_CYCLE_MS);

    return () => window.clearInterval(timer);
  }, [paused, selectedIndex]);

  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-8 bg-background">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <Reveal className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-brand-accent-foreground">
            <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
            {t("eyebrow")}
          </p>
          <h2 id="features-title" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.2] font-bold text-foreground">
            {t("title")}
          </h2>
          <p className="mt-3 max-w-2xl text-body text-muted-foreground">
            {t("description")}
          </p>
        </Reveal>

        <Reveal
          delay={100}
          className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12"
        >
          <div
            className="divide-y border-y"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {FEATURES.map(({ key, icon: Icon }, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedIndex(index)}
                  className={`group relative flex w-full items-start gap-4 overflow-hidden py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                    isSelected
                      ? "-mx-4 rounded-xl border-transparent bg-primary-soft/55 px-4"
                      : "-mx-2 rounded-lg px-2 hover:bg-secondary-surface/60"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isSelected
                        ? key === "emergency"
                          ? "bg-emergency text-emergency-foreground"
                          : "bg-primary text-primary-foreground"
                        : "bg-primary-soft text-primary"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-card-heading font-semibold transition-colors ${isSelected ? "text-primary" : "text-foreground"}`}>
                        {t(`${key}Title`)}
                      </h3>
                      <ArrowRight
                        aria-hidden="true"
                        className={`size-4 shrink-0 transition-transform ${
                          isSelected ? "translate-x-0.5 text-primary" : "text-muted-foreground/50 group-hover:translate-x-0.5"
                        }`}
                      />
                    </div>
                    <p className="mt-1 text-caption leading-relaxed text-muted-foreground">
                      {t(`${key}Description`)}
                    </p>
                  </div>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-primary/45"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className="lg:sticky lg:top-24"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div
              key={activeFeature.key}
              className="relative flex min-h-[28rem] flex-col justify-end overflow-hidden rounded-2xl bg-[#18141c] text-white shadow-md sm:min-h-[34rem]"
            >
              <Image
                src={activeFeature.previewImage}
                alt={t(`${activeFeature.key}Title`)}
                fill
                sizes="(max-width: 1024px) 100vw, 52vw"
                className="object-cover object-center animate-[heirloom-enter_450ms_ease-out]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18141c]/95 via-[#18141c]/45 to-transparent"
              />
              <div className="relative z-10 p-6 sm:p-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-timestamp font-semibold text-[#e5bf91] backdrop-blur-xs">
                  <ActiveIcon aria-hidden="true" className="size-3.5" />
                  {t("spotlightLabel")}
                </div>
                <h4 className="mt-3 text-[clamp(1.375rem,2.4vw,1.85rem)] font-bold text-white">
                  {t(`${activeFeature.key}Title`)}
                </h4>
                <p className="mt-2 max-w-xl text-body leading-relaxed text-white/85">
                  {t(`${activeFeature.key}Spotlight`)}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <Button asChild size="lg" className="bg-[#c49a6c] text-[#18141c] hover:bg-[#d5ae82]">
                    <Link href={activeFeature.href}>
                      {t("openModule")}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </Button>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {FEATURES.map((item, idx) => (
                      <span
                        key={item.key}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === selectedIndex ? "w-6 bg-[#e5bf91]" : "w-1.5 bg-white/35"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
