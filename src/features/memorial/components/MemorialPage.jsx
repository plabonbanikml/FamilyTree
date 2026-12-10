"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  BookHeart,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DATASET_CATEGORIES,
  GUIDED_PROMPTS,
  INITIAL_ARCHIVE_ITEMS,
  INITIAL_CONSENT,
  INITIAL_FAMILY_MEMORIALS,
  TRUSTED_VERIFIERS,
  buildAiBiography,
  computeDatasetStats,
} from "@/features/memorial/data/memorialSeed";
import { ArchiveItemDialog } from "@/features/memorial/components/ArchiveItemDialog";
import { FamilyMemorialView } from "@/features/memorial/components/FamilyMemorialView";

const CATEGORY_ICONS = {
  notes: FileText,
  photos: ImageIcon,
  videos: Video,
  achievements: Award,
  chapters: BookOpen,
};

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `mem-${Date.now()}-${Math.random()}`;

export function MemorialPage() {
  const t = useTranslations("Memorial");
  const locale = useLocale();

  const [tab, setTab] = useState("archive");
  const [items, setItems] = useState(INITIAL_ARCHIVE_ITEMS);
  const [consent, setConsent] = useState(INITIAL_CONSENT);
  const [memorials, setMemorials] = useState(INITIAL_FAMILY_MEMORIALS);
  const [activeMemorialId, setActiveMemorialId] = useState(
    INITIAL_FAMILY_MEMORIALS[0]?.id || ""
  );

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [simulatedPassing, setSimulatedPassing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const stats = useMemo(() => computeDatasetStats(items), [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.summary} ${item.year || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [items, categoryFilter, query]);

  const consentedItems = useMemo(
    () => items.filter((item) => item.visibility === "memorial"),
    [items]
  );

  const aiBioPreview = useMemo(
    () => (consent.allowAiCompanion ? buildAiBiography(items, locale) : null),
    [consent.allowAiCompanion, items, locale]
  );

  const activeMemorial =
    memorials.find((m) => m.id === activeMemorialId) || memorials[0];

  const hasVerifierQuorum = consent.verifiers.length >= 2;
  const canAutoPublish =
    consent.publishMemorial &&
    consent.autoPostToFamily &&
    hasVerifierQuorum &&
    consentedItems.length > 0;

  function notify(text) {
    setStatusMessage(text);
    setTimeout(() => setStatusMessage(""), 4000);
  }

  function handleSaveItem(saved) {
    if (saved.id) {
      setItems((all) =>
        all.map((entry) => (entry.id === saved.id ? saved : entry))
      );
      notify(t("notices.itemUpdated"));
    } else {
      setItems((all) => [{ ...saved, id: makeId() }, ...all]);
      notify(t("notices.itemAdded"));
    }
    setEditingItem(null);
  }

  function handleDeleteItem(id) {
    setItems((all) => all.filter((entry) => entry.id !== id));
    notify(t("notices.itemDeleted"));
  }

  function toggleItemMemorial(id) {
    setItems((all) =>
      all.map((entry) => {
        if (entry.id !== id) return entry;
        const nextVisibility =
          entry.visibility === "memorial" ? "private" : "memorial";
        return {
          ...entry,
          visibility: nextVisibility,
          allowAi: nextVisibility === "memorial" ? entry.allowAi : false,
        };
      })
    );
  }

  function toggleItemAi(id) {
    setItems((all) =>
      all.map((entry) =>
        entry.id === id && entry.visibility === "memorial"
          ? { ...entry, allowAi: !entry.allowAi }
          : entry
      )
    );
  }

  function toggleVerifier(verifierId) {
    setConsent((current) => {
      const exists = current.verifiers.includes(verifierId);
      const next = exists
        ? current.verifiers.filter((id) => id !== verifierId)
        : [...current.verifiers, verifierId];
      return { ...current, verifiers: next };
    });
  }

  function openPromptDialog(prompt) {
    setEditingItem({
      id: null,
      category: prompt.category,
      title: t(`prompts.${prompt.id}.title`),
      year: prompt.year,
      summary: "",
      visibility: "memorial",
      allowAi: true,
      mediaType: "none",
      mediaUrl: null,
      mediaName: "",
    });
    setDialogOpen(true);
  }

  function handleLightCandle(memorialId) {
    setMemorials((all) =>
      all.map((entry) =>
        entry.id === memorialId
          ? { ...entry, candles: entry.candles + 1 }
          : entry
      )
    );
  }

  function handleAddTribute(memorialId, tribute) {
    setMemorials((all) =>
      all.map((entry) =>
        entry.id === memorialId
          ? { ...entry, tributes: [tribute, ...entry.tributes] }
          : entry
      )
    );
    notify(t("notices.tributePosted"));
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-5 pb-8">
      {/* Compact Cohesive Heirloom Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-400">
            <BookHeart aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{t("title")}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <ShieldCheck aria-hidden="true" className="size-3" />
                {t("eyebrow")}
              </span>
            </div>
            <p className="mt-0.5 max-w-xl text-caption text-muted-foreground">{t("description")}</p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="h-9 shrink-0 gap-1.5 rounded-xl px-4 text-xs"
          onClick={() => {
            setEditingItem(null);
            setDialogOpen(true);
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("actions.addMemory")}
        </Button>
      </header>

      {statusMessage && (
        <p
          role="status"
          className="rounded-xl bg-success-soft px-4 py-2.5 text-caption font-medium text-success"
        >
          {statusMessage}
        </p>
      )}

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <div className="overflow-x-auto">
          <TabsList className="h-auto w-max rounded-xl bg-secondary-surface/80 p-1">
            <TabsTrigger value="archive" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
              <BookHeart aria-hidden="true" className="mr-1.5 size-3.5" />
              {t("tabs.archive")}
            </TabsTrigger>
            <TabsTrigger value="consent" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
              <ShieldCheck aria-hidden="true" className="mr-1.5 size-3.5" />
              {t("tabs.consent")}
            </TabsTrigger>
            <TabsTrigger value="family" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
              <Users aria-hidden="true" className="mr-1.5 size-3.5" />
              {t("tabs.family")}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: MY LIFE ARCHIVE */}
        <TabsContent value="archive" className="mt-0 space-y-5">
          {/* Dataset Readiness Summary */}
          <section className="rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("archive.readinessTitle")}
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {t("archive.readinessSubtitle", {
                    memorialCount: stats.memorialCount,
                    aiCount: stats.aiCount,
                  })}
                </p>
              </div>
              <Badge variant="secondary" className="px-3 py-1 text-caption">
                {t("archive.readinessScore", { percent: stats.readiness })}
              </Badge>
            </div>

            <Progress value={stats.readiness} className="mt-3 h-2" />

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {DATASET_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat] || FileText;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setCategoryFilter((current) =>
                        current === cat ? "all" : cat
                      )
                    }
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                      categoryFilter === cat
                        ? "border-primary bg-primary-soft/60"
                        : "bg-muted/40 hover:bg-muted"
                    }`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-nav font-bold">
                        {stats.byCategory[cat]}
                      </p>
                      <p className="truncate text-timestamp text-muted-foreground">
                        {t(`categories.${cat}`)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Guided Life Prompts */}
          <section className="space-y-3 rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              <h2 className="text-card-heading font-semibold">
                {t("archive.promptsTitle")}
              </h2>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {GUIDED_PROMPTS.map((prompt) => (
                <button
                  key={prompt.id}
                  type="button"
                  onClick={() => openPromptDialog(prompt)}
                  className="rounded-xl border border-dashed bg-background/60 p-3.5 text-left transition hover:border-primary hover:bg-primary-soft/40"
                >
                  <span className="text-timestamp font-semibold text-primary">
                    {t(`categories.${prompt.category}`)}
                  </span>
                  <p className="mt-1 text-caption font-medium text-foreground">
                    {t(`prompts.${prompt.id}.question`)}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Search & Category Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-3 size-4 text-muted-foreground"
              />
              <Input
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("archive.searchPlaceholder")}
                aria-label={t("archive.searchPlaceholder")}
              />
            </label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                className="sm:w-52"
                aria-label={t("archive.filterLabel")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("archive.allCategories")}</SelectItem>
                {DATASET_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Dataset Items Grid */}
          {filteredItems.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredItems.map((item) => {
                const Icon = CATEGORY_ICONS[item.category] || FileText;
                const inMemorial = item.visibility === "memorial";
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border bg-card p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                            <Icon aria-hidden="true" className="size-4" />
                          </span>
                          <div>
                            <span className="text-timestamp font-semibold text-primary">
                              {t(`categories.${item.category}`)}
                            </span>
                            {item.year && (
                              <span className="ml-1.5 text-timestamp text-muted-foreground">
                                · {item.year}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t("actions.editItem", {
                              title: item.title,
                            })}
                            onClick={() => {
                              setEditingItem(item);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t("actions.deleteItem", {
                              title: item.title,
                            })}
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>

                      <h3 className="mt-3 text-card-heading font-semibold">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-caption text-muted-foreground">
                        {item.summary}
                      </p>

                      {item.mediaUrl && item.mediaType === "image" && (
                        <div className="relative mt-3 h-44 w-full overflow-hidden rounded-xl border">
                          <Image
                            src={item.mediaUrl}
                            alt={item.title}
                            fill
                            unoptimized={item.mediaUrl.startsWith("blob:")}
                            className="object-cover"
                          />
                        </div>
                      )}

                      {item.mediaType === "video" && (
                        <div className="mt-3 rounded-lg border bg-muted/50 px-3 py-2 text-timestamp text-muted-foreground">
                          <Video
                            aria-hidden="true"
                            className="mr-1.5 inline size-3.5 text-primary"
                          />
                          {item.mediaName || t("archive.videoAttached")}
                        </div>
                      )}
                    </div>

                    {/* Per-item Consent Footer */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <button
                        type="button"
                        onClick={() => toggleItemMemorial(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-timestamp font-medium transition ${
                          inMemorial
                            ? "bg-success-soft text-success"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {inMemorial ? (
                          <Eye aria-hidden="true" className="size-3.5" />
                        ) : (
                          <Lock aria-hidden="true" className="size-3.5" />
                        )}
                        {inMemorial
                          ? t("archive.includedInMemorial")
                          : t("archive.privateDraft")}
                      </button>

                      <button
                        type="button"
                        disabled={!inMemorial}
                        onClick={() => toggleItemAi(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-timestamp font-medium transition disabled:opacity-45 ${
                          inMemorial && item.allowAi
                            ? "bg-primary-soft text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Sparkles aria-hidden="true" className="size-3.5" />
                        {inMemorial && item.allowAi
                          ? t("archive.aiEnabled")
                          : t("archive.aiOff")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
              <BookHeart className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 text-nav font-semibold">
                {t("archive.emptyTitle")}
              </p>
              <p className="mt-1 text-caption text-muted-foreground">
                {t("archive.emptyDescription")}
              </p>
            </div>
          )}
        </TabsContent>

        {/* TAB 2: CONSENT & SYSTEM AUTO-PUBLISH */}
        <TabsContent value="consent" className="mt-5">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            {/* Consent Controls */}
            <section className="space-y-5 rounded-2xl border bg-card p-5">
              <div>
                <h2 className="text-card-heading font-semibold">
                  {t("consent.title")}
                </h2>
                <p className="mt-1 text-caption text-muted-foreground">
                  {t("consent.subtitle")}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 rounded-xl border p-3.5">
                  <div>
                    <p className="text-caption font-semibold">
                      {t("consent.publishLabel")}
                    </p>
                    <p className="mt-0.5 text-timestamp text-muted-foreground">
                      {t("consent.publishDesc")}
                    </p>
                  </div>
                  <Switch
                    checked={consent.publishMemorial}
                    onCheckedChange={(checked) =>
                      setConsent((c) => ({ ...c, publishMemorial: checked }))
                    }
                    aria-label={t("consent.publishLabel")}
                  />
                </div>

                <div className="flex items-start justify-between gap-4 rounded-xl border p-3.5">
                  <div>
                    <p className="text-caption font-semibold">
                      {t("consent.autoPostLabel")}
                    </p>
                    <p className="mt-0.5 text-timestamp text-muted-foreground">
                      {t("consent.autoPostDesc")}
                    </p>
                  </div>
                  <Switch
                    checked={consent.autoPostToFamily}
                    disabled={!consent.publishMemorial}
                    onCheckedChange={(checked) =>
                      setConsent((c) => ({ ...c, autoPostToFamily: checked }))
                    }
                    aria-label={t("consent.autoPostLabel")}
                  />
                </div>

                <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/20 bg-primary-soft/30 p-3.5">
                  <div>
                    <p className="flex items-center gap-1.5 text-caption font-semibold">
                      <Sparkles
                        aria-hidden="true"
                        className="size-3.5 text-primary"
                      />
                      {t("consent.aiLabel")}
                    </p>
                    <p className="mt-0.5 text-timestamp text-muted-foreground">
                      {t("consent.aiDesc")}
                    </p>
                  </div>
                  <Switch
                    checked={consent.allowAiCompanion}
                    disabled={!consent.publishMemorial}
                    onCheckedChange={(checked) =>
                      setConsent((c) => ({ ...c, allowAiCompanion: checked }))
                    }
                    aria-label={t("consent.aiLabel")}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-caption font-medium">
                  {t("consent.audienceLabel")}
                  <Select
                    value={consent.audience}
                    onValueChange={(audience) =>
                      setConsent((c) => ({ ...c, audience }))
                    }
                  >
                    <SelectTrigger className="mt-1.5 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="immediate">
                        {t("consent.audiences.immediate")}
                      </SelectItem>
                      <SelectItem value="family">
                        {t("consent.audiences.family")}
                      </SelectItem>
                      <SelectItem value="invite">
                        {t("consent.audiences.invite")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </label>

                <label className="block text-caption font-medium">
                  {t("consent.farewellHeadlineLabel")}
                  <Input
                    className="mt-1.5"
                    value={consent.farewellHeadline}
                    onChange={(e) =>
                      setConsent((c) => ({
                        ...c,
                        farewellHeadline: e.target.value,
                      }))
                    }
                    maxLength={140}
                  />
                </label>
              </div>

              {/* Trusted Verifiers Quorum */}
              <div className="space-y-2.5 rounded-xl border bg-muted/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-caption font-semibold">
                    {t("consent.verifiersTitle")}
                  </h3>
                  <Badge
                    variant={hasVerifierQuorum ? "secondary" : "destructive"}
                  >
                    {t("consent.quorumCount", {
                      count: consent.verifiers.length,
                    })}
                  </Badge>
                </div>
                <p className="text-timestamp text-muted-foreground">
                  {t("consent.verifiersDesc")}
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {TRUSTED_VERIFIERS.map((person) => {
                    const selected = consent.verifiers.includes(person.id);
                    return (
                      <label
                        key={person.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-caption transition ${
                          selected
                            ? "border-primary bg-primary-soft/50"
                            : "bg-background"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={selected}
                          onChange={() => toggleVerifier(person.id)}
                        />
                        <span className="min-w-0 truncate">
                          <span className="block font-medium">
                            {person.name}
                          </span>
                          <span className="block text-timestamp text-muted-foreground">
                            {t(person.relationKey)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Live Preview of System Auto-Post */}
            <section className="space-y-4 rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-card-heading font-semibold">
                    {t("preview.title")}
                  </h2>
                  <p className="mt-1 text-caption text-muted-foreground">
                    {t("preview.subtitle")}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={simulatedPassing ? "secondary" : "outline"}
                  disabled={!canAutoPublish}
                  onClick={() => setSimulatedPassing((value) => !value)}
                >
                  <Send aria-hidden="true" className="size-3.5" />
                  {simulatedPassing
                    ? t("preview.hideSimulation")
                    : t("preview.simulateButton")}
                </Button>
              </div>

              {!canAutoPublish ? (
                <div className="rounded-xl border border-dashed bg-muted/40 p-6 text-center text-caption text-muted-foreground">
                  {t("preview.requirementsNotMet")}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-primary/25 bg-background p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary" className="gap-1">
                        <CheckCircle2
                          aria-hidden="true"
                          className="size-3.5 text-success"
                        />
                        {simulatedPassing
                          ? t("preview.simulatedLiveBadge")
                          : t("preview.scheduledBadge")}
                      </Badge>
                      <span className="text-timestamp text-muted-foreground">
                        {t(`consent.audiences.${consent.audience}`)}
                      </span>
                    </div>

                    <p className="mt-3 text-nav font-semibold text-foreground">
                      {t("preview.autoPostHeading")}
                    </p>
                    <p className="mt-1 text-body italic text-foreground/90">
                      “{consent.farewellHeadline}”
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {consentedItems.slice(0, 4).map((item) => (
                        <Badge key={item.id} variant="outline">
                          {t(`categories.${item.category}`)}: {item.title}
                        </Badge>
                      ))}
                    </div>

                    <p className="mt-3 text-timestamp text-muted-foreground">
                      {t("preview.datasetSummary", {
                        count: consentedItems.length,
                      })}
                    </p>
                  </div>

                  {/* AI Preview Card */}
                  <div className="rounded-xl border bg-primary-soft/35 p-4">
                    <h3 className="flex items-center gap-1.5 text-caption font-semibold">
                      <Sparkles
                        aria-hidden="true"
                        className="size-4 text-primary"
                      />
                      {t("ai.previewHeading")}
                    </h3>
                    {consent.allowAiCompanion && aiBioPreview ? (
                      <div className="mt-2 space-y-2 text-caption text-foreground/90">
                        {aiBioPreview.paragraphs.map((line, index) => (
                          <p key={index}>{line}</p>
                        ))}
                        <p className="text-timestamp text-muted-foreground">
                          {t("ai.groundedSources", {
                            count: aiBioPreview.sourceCount,
                          })}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-caption text-muted-foreground">
                        {t("ai.disabledByConsent")}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </TabsContent>

        {/* TAB 3: ACTIVE FAMILY MEMORIALS */}
        <TabsContent value="family" className="mt-5 space-y-5">
          {memorials.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {memorials.map((entry) => (
                <Button
                  key={entry.id}
                  type="button"
                  size="sm"
                  variant={
                    entry.id === activeMemorial?.id ? "default" : "outline"
                  }
                  onClick={() => setActiveMemorialId(entry.id)}
                >
                  {entry.name}
                </Button>
              ))}
            </div>
          )}

          {activeMemorial && (
            <FamilyMemorialView
              memorial={activeMemorial}
              onLightCandle={handleLightCandle}
              onAddTribute={handleAddTribute}
            />
          )}
        </TabsContent>
      </Tabs>

      <ArchiveItemDialog
        key={`${dialogOpen ? "open" : "closed"}-${editingItem?.id || editingItem?.title || "new"}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialItem={editingItem}
        onSave={handleSaveItem}
      />
    </main>
  );
}
