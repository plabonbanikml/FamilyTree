"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  BookOpen,
  FileText,
  Flame,
  Image as ImageIcon,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  answerFromDataset,
  buildAiBiography,
} from "@/features/memorial/data/memorialSeed";

const CATEGORY_ICONS = {
  notes: FileText,
  photos: ImageIcon,
  videos: Video,
  achievements: Award,
  chapters: BookOpen,
};

export function FamilyMemorialView({ memorial, onLightCandle, onAddTribute }) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const [candleLit, setCandleLit] = useState(false);
  const [tributeAuthor, setTributeAuthor] = useState("");
  const [tributeRelation, setTributeRelation] = useState("");
  const [tributeMessage, setTributeMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState(null);

  const biography = memorial.aiEnabled
    ? buildAiBiography(memorial.dataset, locale)
    : null;

  function handleCandle() {
    if (candleLit) return;
    setCandleLit(true);
    onLightCandle(memorial.id);
  }

  function handleTributeSubmit(event) {
    event.preventDefault();
    if (!tributeMessage.trim()) return;
    onAddTribute(memorial.id, {
      id: `trib-${Date.now()}`,
      author: tributeAuthor.trim() || t("family.defaultAuthor"),
      relation: tributeRelation.trim() || t("family.defaultRelation"),
      date: new Date().toISOString().slice(0, 10),
      message: tributeMessage.trim(),
    });
    setTributeAuthor("");
    setTributeRelation("");
    setTributeMessage("");
  }

  function handleAskAi(event) {
    event.preventDefault();
    if (!question.trim() || !memorial.aiEnabled) return;
    setAiResponse(answerFromDataset(question, memorial.dataset, locale));
  }

  return (
    <div className="space-y-6">
      {/* Heirloom Memorial Hero */}
      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[auto_1fr] md:items-center">
          <div className="relative size-28 overflow-hidden rounded-2xl border-2 border-primary/20 bg-muted sm:size-32">
            {memorial.portrait ? (
              <Image
                src={memorial.portrait}
                alt={memorial.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-section font-bold text-primary">
                {memorial.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1">
                <ShieldCheck aria-hidden="true" className="size-3.5 text-primary" />
                {t("family.systemPublishedBadge")}
              </Badge>
              {memorial.aiEnabled && (
                <Badge variant="outline" className="gap-1">
                  <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
                  {t("family.aiConsentedBadge")}
                </Badge>
              )}
              <span className="text-timestamp text-muted-foreground">
                {t("family.publishedOn", { date: memorial.publishedDate })}
              </span>
            </div>

            <div>
              <h2 className="text-section font-bold text-foreground">
                {memorial.name}
              </h2>
              <p className="text-caption font-medium text-muted-foreground">
                {t(memorial.relationKey)} · {memorial.years}
              </p>
            </div>

            <p className="max-w-2xl text-body italic text-foreground/90">
              “{memorial.epitaph}”
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="button"
                variant={candleLit ? "secondary" : "default"}
                onClick={handleCandle}
              >
                <Flame aria-hidden="true" className="size-4" />
                {candleLit
                  ? t("family.candleLit", { count: memorial.candles })
                  : t("family.lightCandle", { count: memorial.candles })}
              </Button>
              <span className="text-caption text-muted-foreground">
                {t("family.datasetCount", { count: memorial.dataset.length })}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(19rem,0.75fr)]">
        {/* Left column: Preserved Dataset & Timeline */}
        <div className="space-y-5">
          {biography && (
            <section className="rounded-xl border border-primary/20 bg-primary-soft/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-card-heading font-semibold">
                  <Sparkles aria-hidden="true" className="size-4 text-primary" />
                  {t("ai.biographyTitle")}
                </h3>
                <span className="text-timestamp text-muted-foreground">
                  {t("ai.groundedSources", { count: biography.sourceCount })}
                </span>
              </div>
              <div className="mt-3 space-y-2 text-body text-foreground/90">
                {biography.paragraphs.map((para, index) => (
                  <p key={index}>{para}</p>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3 rounded-xl border bg-card p-5">
            <h3 className="text-card-heading font-semibold">
              {t("family.preservedDatasetHeading")}
            </h3>
            <div className="space-y-3">
              {memorial.dataset.map((item) => {
                const Icon = CATEGORY_ICONS[item.category] || FileText;
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border bg-background/60 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-timestamp font-semibold text-primary">
                            {t(`categories.${item.category}`)}
                          </span>
                          {item.year && (
                            <span className="text-timestamp text-muted-foreground">
                              · {item.year}
                            </span>
                          )}
                        </div>
                        <h4 className="mt-0.5 text-nav font-semibold">
                          {item.title}
                        </h4>
                        <p className="mt-1.5 text-caption text-muted-foreground">
                          {item.summary}
                        </p>
                        {item.mediaUrl && item.mediaType === "image" && (
                          <div className="relative mt-3 h-48 w-full overflow-hidden rounded-lg border">
                            <Image
                              src={item.mediaUrl}
                              alt={item.title}
                              fill
                              unoptimized={item.mediaUrl.startsWith("blob:")}
                              className="object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right column: Grounded AI Companion + Tribute Wall */}
        <aside className="space-y-5">
          {memorial.aiEnabled && (
            <section className="space-y-3 rounded-xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Sparkles aria-hidden="true" className="size-4 text-primary" />
                <h3 className="text-card-heading font-semibold">
                  {t("ai.companionTitle")}
                </h3>
              </div>
              <p className="text-caption text-muted-foreground">
                {t("ai.companionDescription")}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {["school", "achievement", "advice"].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="rounded-full border bg-muted/60 px-2.5 py-1 text-timestamp text-foreground hover:bg-muted"
                    onClick={() => {
                      const promptText = t(`ai.sampleQuestions.${sample}`);
                      setQuestion(promptText);
                      setAiResponse(
                        answerFromDataset(promptText, memorial.dataset, locale)
                      );
                    }}
                  >
                    {t(`ai.sampleQuestions.${sample}`)}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAskAi} className="flex gap-2">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={t("ai.askPlaceholder")}
                  aria-label={t("ai.askPlaceholder")}
                />
                <Button type="submit" size="icon" aria-label={t("ai.askButton")}>
                  <Send aria-hidden="true" className="size-4" />
                </Button>
              </form>

              {aiResponse && (
                <div className="rounded-lg border border-primary/20 bg-primary-soft/40 p-3.5 text-caption">
                  <p className="text-foreground">{aiResponse.answer}</p>
                  <p className="mt-2 text-timestamp text-muted-foreground">
                    {t("ai.citedFrom")}:{" "}
                    {aiResponse.sources.map((src) => src.title).join(" · ")}
                  </p>
                </div>
              )}
            </section>
          )}

          <section className="space-y-4 rounded-xl border bg-card p-5">
            <div>
              <h3 className="text-card-heading font-semibold">
                {t("family.tributeWallTitle")}
              </h3>
              <p className="mt-1 text-caption text-muted-foreground">
                {t("family.tributeWallSubtitle")}
              </p>
            </div>

            <form onSubmit={handleTributeSubmit} className="space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  value={tributeAuthor}
                  onChange={(e) => setTributeAuthor(e.target.value)}
                  placeholder={t("family.yourName")}
                  aria-label={t("family.yourName")}
                />
                <Input
                  value={tributeRelation}
                  onChange={(e) => setTributeRelation(e.target.value)}
                  placeholder={t("family.yourRelation")}
                  aria-label={t("family.yourRelation")}
                />
              </div>
              <Textarea
                value={tributeMessage}
                onChange={(e) => setTributeMessage(e.target.value)}
                placeholder={t("family.tributePlaceholder")}
                aria-label={t("family.tributePlaceholder")}
                className="min-h-20"
                required
              />
              <Button type="submit" size="sm" className="w-full">
                {t("family.postTribute")}
              </Button>
            </form>

            <div className="space-y-3 pt-1">
              {memorial.tributes.map((tribute) => (
                <article
                  key={tribute.id}
                  className="rounded-lg border bg-muted/40 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-caption font-semibold">
                      {tribute.author}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {tribute.relation}
                      </span>
                    </p>
                    <time className="text-timestamp text-muted-foreground">
                      {tribute.date}
                    </time>
                  </div>
                  <p className="mt-1.5 text-caption text-foreground/90">
                    {tribute.message}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
