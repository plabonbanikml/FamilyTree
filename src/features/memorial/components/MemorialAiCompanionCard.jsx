"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { answerFromDataset } from "@/features/memorial/utils";

export function MemorialAiCompanionCard({ consentedDataset }) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const [question, setQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState(null);

  function handleAskAi(event) {
    event.preventDefault();
    if (!question.trim()) return;
    setAiResponse(answerFromDataset(question, consentedDataset, locale));
  }

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden="true" className="size-4 text-primary" />
        <h3 className="text-card-heading font-semibold text-foreground">
          {t("ai.companionTitle")}
        </h3>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t("ai.companionDescription")}
      </p>

      {/* Dynamic grounded prompt chips built ONLY from actual AI-opted categories */}
      <div className="flex flex-wrap gap-1.5">
        {["chapters", "achievements", "notes"]
          .filter((cat) => consentedDataset.some((item) => item.allowAi && item.category === cat))
          .map((cat) => {
            const chipText = t(`ai.dynamicPrompts.${cat}`);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setQuestion(chipText);
                  setAiResponse(answerFromDataset(chipText, consentedDataset, locale));
                }}
                className="rounded-full border border-border bg-secondary-surface/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
              >
                {chipText}
              </button>
            );
          })}
      </div>

      <form onSubmit={handleAskAi} className="space-y-2">
        <Label htmlFor="memorial-ai-question" className="sr-only">
          {t("ai.askPlaceholder")}
        </Label>
        <div className="flex gap-2">
          <Input
            id="memorial-ai-question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t("ai.askPlaceholderShort")}
            className="rounded-xl text-xs"
          />
          <Button type="submit" size="icon" className="shrink-0 rounded-xl" aria-label={t("ai.askButton")}>
            <Send aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </form>

      <p className="text-[11px] text-muted-foreground">{t("ai.nonImpersonationNote")}</p>

      {aiResponse && (
        <div className="rounded-xl border border-primary/20 bg-primary-soft/35 p-3.5 text-xs">
          <p className="leading-relaxed text-foreground">{aiResponse.answer}</p>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {t("ai.citedFrom")}: {aiResponse.sources.map((src) => src.title).join(" · ")}
          </p>
        </div>
      )}
    </section>
  );
}
