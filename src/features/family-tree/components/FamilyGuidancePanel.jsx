"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function FamilyGuidancePanel({ steps }) {
  const t = useTranslations("RealFamilyTree.guidance");
  return <section aria-label={t("title")} className="rounded-xl border bg-card p-4 sm:p-5">
    <div className="flex items-center gap-2"><span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary"><Sparkles className="size-4" /></span><h2 className="text-card-heading font-semibold">{t("title")}</h2></div>
    <p className="mt-2 text-caption text-muted-foreground">{t("description")}</p>
    <div className="mt-4 divide-y">{steps.map((step) => <div key={step.key} className="py-3 first:pt-0 last:pb-0"><h3 className="text-nav font-semibold">{step.title}</h3>{step.space && <p lang={step.space.lang} className="mt-1 text-caption font-medium">{step.space.name}</p>}{step.person && <p lang={step.person.lang} className="mt-1 text-caption font-medium">{step.person.name}</p>}<p className="mt-1 text-caption text-muted-foreground">{step.description}</p><Button type="button" variant="link" size="sm" className="mt-1 h-auto min-h-11 px-0" onClick={step.onAction}>{step.action}<ArrowRight aria-hidden="true" className="size-4" /></Button></div>)}</div>
  </section>;
}
