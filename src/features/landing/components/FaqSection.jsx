"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Reveal } from "@/features/landing/components/Reveal";

const FAQ_KEYS = ["privacy", "emergencyQr", "legacyAlive", "elderly", "free"];

export function FaqSection() {
  const t = useTranslations("Landing.faq");
  const [openKey, setOpenKey] = useState("privacy");

  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-8 border-t bg-secondary-surface/50">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <Reveal>
            <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-brand-accent-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
              {t("eyebrow")}
            </p>
            <h2 id="faq-title" className="text-[clamp(1.75rem,3.2vw,2.35rem)] leading-[1.2] font-bold text-foreground">
              {t("title")}
            </h2>
            <p className="mt-3 max-w-md text-body text-muted-foreground">{t("description")}</p>
          </Reveal>

          <Reveal delay={100} className="divide-y border-y">
            {FAQ_KEYS.map((key) => {
              const isOpen = openKey === key;
              return (
                <div key={key}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="text-card-heading font-semibold text-foreground">
                      {t(`items.${key}.q`)}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`size-5 shrink-0 text-primary transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 pr-8 text-nav leading-relaxed text-muted-foreground animate-[heirloom-enter_200ms_ease-out]">
                      {t(`items.${key}.a`)}
                    </p>
                  )}
                </div>
              );
            })}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
