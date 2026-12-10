"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Archive,
  ArrowRight,
  BookHeart,
  CheckCircle2,
  Circle,
  Eye,
  FileText,
  FlaskConical,
  KeyRound,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  VAULT_CATEGORIES,
  VAULT_PEOPLE,
  computeReadiness,
  generateAccessKey,
  getPerson,
  getProtocolStage,
} from "@/features/death-vault/utils";
import { resetDeathVault, updateDeathVault, useDeathVaultStore } from "@/features/death-vault/vaultStore";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
import { VaultItemDialog } from "@/features/death-vault/components/VaultItemDialog";
import { VaultReaderDialog } from "@/features/death-vault/components/VaultReaderDialog";
import { VaultLockScreen } from "@/features/death-vault/components/VaultLockScreen";
import { AccessKeyDialog } from "@/features/death-vault/components/AccessKeyDialog";
import { VaultSafetyTab } from "@/features/death-vault/components/VaultSafetyTab";
import { VaultSimulationTab } from "@/features/death-vault/components/VaultSimulationTab";

export function DeathVaultPage() {
  const t = useTranslations("DeathVault");
  const state = useDeathVaultStore();

  const [tab, setTab] = useState("vault");
  const [locked, setLocked] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [readingItem, setReadingItem] = useState(null);
  const [accessKeyOpen, setAccessKeyOpen] = useState(false);

  const stage = getProtocolStage(state);
  const readiness = useMemo(() => computeReadiness(state), [state]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.note}`.toLowerCase().includes(q);
    });
  }, [state.items, categoryFilter, query]);

  const categoryCounts = useMemo(() => {
    const counts = { all: state.items.length };
    for (const key of VAULT_CATEGORIES) counts[key] = 0;
    for (const item of state.items) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [state.items]);

  function openNewItem() {
    setEditingItem(null);
    setEditorOpen(true);
  }

  function openEditItem(item) {
    setEditingItem(item);
    setEditorOpen(true);
  }

  function handleSaveItem(savedItem) {
    updateDeathVault((current) => {
      const exists = current.items.some((entry) => entry.id === savedItem.id);
      const nextItems = exists
        ? current.items.map((entry) => (entry.id === savedItem.id ? savedItem : entry))
        : [savedItem, ...current.items];
      return { ...current, items: nextItems };
    });
    toast.success(editingItem ? t("itemUpdatedToast") : t("saved"));
    setEditingItem(null);
  }

  function handleDeleteItem(id) {
    updateDeathVault((current) => ({
      ...current,
      items: current.items.filter((entry) => entry.id !== id),
    }));
    toast.success(t("itemDeletedToast"));
  }

  function toggleBeneficiaryPerson(personId) {
    updateDeathVault((current) => {
      const isAlready = current.beneficiaryIds.includes(personId);
      const nextBeneficiaries = isAlready
        ? current.beneficiaryIds.filter((id) => id !== personId)
        : [...current.beneficiaryIds, personId];
      // Conflict-of-interest safeguard: remove from independent verifiers if added as beneficiary
      const nextVerifiers = !isAlready
        ? current.trustedVerifierIds.filter((id) => id !== personId)
        : current.trustedVerifierIds;
      const nextAcceptances = { ...current.acceptances };
      if (!isAlready && !nextAcceptances[personId]) nextAcceptances[personId] = "pending";
      return {
        ...current,
        beneficiaryIds: nextBeneficiaries,
        trustedVerifierIds: nextVerifiers,
        acceptances: nextAcceptances,
      };
    });
    toast.success(t("peopleTab.updatedToast"));
  }

  function toggleTrustedVerifier(personId) {
    updateDeathVault((current) => {
      if (current.beneficiaryIds.includes(personId)) {
        toast.error(t("peopleTab.conflictToast"));
        return current;
      }
      const isAlready = current.trustedVerifierIds.includes(personId);
      const nextVerifiers = isAlready
        ? current.trustedVerifierIds.filter((id) => id !== personId)
        : [...current.trustedVerifierIds, personId];
      return { ...current, trustedVerifierIds: nextVerifiers };
    });
  }

  function handleHeartbeatCheckIn() {
    const today = new Date().toISOString().slice(0, 10);
    updateDeathVault((current) => ({
      ...current,
      lastCheckIn: today,
      protocol: {
        ...current.protocol,
        disputed: current.protocol.reportSubmitted ? true : current.protocol.disputed,
        auditLog: [
          { id: `log-${Date.now()}`, date: today, actionKey: "audit.heartbeatOk", actor: "Sami Hasan" },
          ...current.protocol.auditLog,
        ],
      },
    }));
    toast.success(t("safetyTab.heartbeatToast"));
  }

  function handleRotateAccessKey() {
    const nextKey = generateAccessKey();
    updateDeathVault((current) => ({ ...current, accessKey: nextKey }));
    toast.success(t("accessKey.rotatedToast"));
  }

  const familyCandidates = VAULT_PEOPLE.filter((p) => p.id !== "owner" && p.role !== "reviewer");

  return (
    <main id="main-content" className="min-w-0 space-y-5">
      {/* Compact Heirloom Sanctuary Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-700/12 text-amber-800 dark:text-amber-300">
            <Archive aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{t("title")}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                <Sparkles aria-hidden="true" className="size-3" />
                {t("trustBadge")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  stage === "frozen"
                    ? "bg-red-500/12 text-red-700"
                    : stage === "released"
                      ? "bg-emerald-500/12 text-emerald-700"
                      : "bg-primary-soft text-primary"
                }`}
              >
                <ShieldCheck aria-hidden="true" className="size-3" />
                {t(`stages.${stage}.badge`)}
              </span>
            </div>
            <p className="mt-0.5 max-w-xl text-caption text-muted-foreground">{t("sanctuarySubtitle")}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAccessKeyOpen(true)}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <KeyRound aria-hidden="true" className="size-3.5 text-amber-700" />
            <span className="hidden sm:inline">{t("accessKey.shortBtn")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLocked((prev) => !prev)}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <LockKeyhole aria-hidden="true" className="size-3.5" />
            <span>{locked ? t("unlockVault") : t("lockVault")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={locked}
            onClick={openNewItem}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("addItem")}
          </Button>
        </div>
      </header>

      {/* Locked State Overlay OR Full 4-Tab Sanctuary */}
      {locked ? (
        <VaultLockScreen
          expectedPin={state.pin}
          itemCount={state.items.length}
          onUnlock={() => {
            setLocked(false);
            toast.success(t("unlockedToast"));
          }}
        />
      ) : (
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList aria-label={t("title")} className="h-auto flex-wrap rounded-xl bg-secondary-surface/80 p-1">
              <TabsTrigger value="vault" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <Archive className="size-3.5" />
                {t("tabs.vault")}
                <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  {state.items.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="people" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <Users className="size-3.5" />
                {t("tabs.people")}
              </TabsTrigger>
              <TabsTrigger value="safety" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <ShieldCheck className="size-3.5" />
                {t("tabs.safety")}
              </TabsTrigger>
              <TabsTrigger value="simulate" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <FlaskConical className="size-3.5" />
                {t("tabs.simulate")}
              </TabsTrigger>
            </TabsList>

            <Button asChild variant="ghost" size="sm" className="h-8 gap-1.5 rounded-xl text-xs text-primary hover:bg-primary-soft/60">
              <Link href="/beneficiary-access">
                <KeyRound className="size-3.5" />
                {t("linkedBeneficiaryPortal")}
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          {/* TAB 1: MY VAULT */}
          <TabsContent value="vault" className="mt-0">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(18.5rem,0.75fr)]">
              <section className="space-y-4">
                {/* Search + Category Pills */}
                <div className="space-y-3 rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs">
                  <div className="relative">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t("search")}
                      aria-label={t("search")}
                      className="h-9 rounded-xl pl-9 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("filter")}>
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("all")}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        categoryFilter === "all"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      }`}
                    >
                      {t("allCategories")}
                      <span className="opacity-75">({categoryCounts.all})</span>
                    </button>
                    {VAULT_CATEGORIES.map((key) => {
                      const meta = getCategoryMeta(key);
                      const Icon = meta.icon;
                      const active = categoryFilter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCategoryFilter(key)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border/80 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}
                        >
                          <Icon aria-hidden="true" className="size-3.5" />
                          {t(`categories.${key}`)}
                          {categoryCounts[key] > 0 && <span className="opacity-75">({categoryCounts[key]})</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vault Items Grid */}
                {filteredItems.length ? (
                  <div className="grid gap-3.5 md:grid-cols-2">
                    {filteredItems.map((item) => {
                      const meta = getCategoryMeta(item.category);
                      const Icon = meta.icon;
                      return (
                        <article
                          key={item.id}
                          className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-surface p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                                >
                                  <Icon aria-hidden="true" className="size-3" />
                                  {t(`categories.${item.category}`)}
                                </span>
                                {item.priority === "immediate" && (
                                  <span className="rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-300">
                                    {t("priorities.immediateShort")}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={t("readItem", { title: item.title })}
                                  onClick={() => setReadingItem(item)}
                                  className="text-muted-foreground hover:text-primary"
                                >
                                  <Eye className="size-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={t("editItem", { title: item.title })}
                                  onClick={() => openEditItem(item)}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={t("deleteItem", { title: item.title })}
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setReadingItem(item)}
                              className="mt-2.5 block w-full text-left focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <h3 className="text-sm font-bold leading-snug text-foreground group-hover:text-primary">
                                {item.title}
                              </h3>
                              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                                {item.note}
                              </p>
                            </button>

                            {item.file && (
                              <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-secondary-surface/80 px-2.5 py-1 text-[11px] font-medium text-foreground">
                                <FileText aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                                <span className="truncate">{item.file.name}</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/65 pt-3">
                            <div className="flex items-center -space-x-1.5">
                              {item.beneficiaries.map((id) => {
                                const person = getPerson(id);
                                if (!person) return null;
                                return (
                                  <span
                                    key={id}
                                    title={person.name}
                                    className="relative size-6 overflow-hidden rounded-full bg-primary-soft ring-2 ring-surface"
                                  >
                                    {person.portrait && (
                                      <Image src={person.portrait} alt={person.name} fill sizes="24px" className="object-cover" />
                                    )}
                                  </span>
                                );
                              })}
                              <span className="pl-2.5 text-[11px] font-medium text-muted-foreground">
                                {item.beneficiaries
                                  .map((id) => getPerson(id)?.name.split(" ")[0])
                                  .filter(Boolean)
                                  .join(", ")}
                              </span>
                            </div>

                            <span className="shrink-0 rounded-md bg-secondary-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              {t(`ruleShort.${item.rule}`)}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
                    <Archive className="mx-auto size-8 text-muted-foreground/70" />
                    <p className="mt-3 text-sm font-semibold text-foreground">{t("emptyTitle")}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{t("emptyDescription")}</p>
                    <Button type="button" size="sm" onClick={openNewItem} className="mt-4 gap-1.5 rounded-xl">
                      <Plus className="size-4" />
                      {t("addItem")}
                    </Button>
                  </div>
                )}
              </section>

              {/* Right Sidebar: Vault Readiness + Connected Legacy Modules */}
              <aside className="space-y-4">
                <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-foreground">{t("readinessTitle")}</h2>
                      <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                        {readiness.percent}%
                      </span>
                    </div>
                    <Progress value={readiness.percent} className="h-2" />
                    <ul className="space-y-2.5">
                      {readiness.checks.map((check) => (
                        <li key={check.key} className="flex items-center gap-2.5 text-xs">
                          {check.done ? (
                            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Circle aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/50" />
                          )}
                          <span className={check.done ? "text-foreground" : "text-muted-foreground"}>
                            {t(`readinessChecks.${check.key}`)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Connected Legacy Ecosystem Card */}
                <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
                  <CardContent className="space-y-3 p-5">
                    <h2 className="text-sm font-bold text-foreground">{t("ecosystem.title")}</h2>
                    <Link
                      href="/beneficiary-access"
                      className="flex items-center gap-3 rounded-xl border border-border/75 bg-background/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/25"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600/12 text-emerald-700">
                        <KeyRound className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground">{t("ecosystem.beneficiaryTitle")}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {t("ecosystem.beneficiaryDesc", { count: state.beneficiaryIds.length })}
                        </p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>

                    <Link
                      href="/memorial"
                      className="flex items-center gap-3 rounded-xl border border-border/75 bg-background/70 p-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/25"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/12 text-fuchsia-700">
                        <BookHeart className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground">{t("ecosystem.memorialTitle")}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{t("ecosystem.memorialDesc")}</p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </CardContent>
                </Card>
              </aside>
            </div>
          </TabsContent>

          {/* TAB 2: PEOPLE & QUORUM */}
          <TabsContent value="people" className="mt-0">
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Beneficiaries */}
              <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-section font-semibold text-foreground">{t("peopleTab.beneficiariesTitle")}</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t("peopleTab.beneficiariesSubtitle")}</p>
                    </div>
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      {state.beneficiaryIds.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {familyCandidates.map((person) => {
                      const active = state.beneficiaryIds.includes(person.id);
                      const count = state.items.filter((i) => i.beneficiaries.includes(person.id)).length;
                      const acceptance = state.acceptances[person.id] || "pending";
                      return (
                        <div
                          key={person.id}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                            active ? "border-emerald-300/70 bg-emerald-50/35 dark:bg-emerald-950/15" : "border-border/75 bg-background/50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="relative size-10 overflow-hidden rounded-full bg-primary-soft ring-2 ring-border/70">
                              {person.portrait && (
                                <Image src={person.portrait} alt={person.name} fill sizes="40px" className="object-cover" />
                              )}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-foreground">{person.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {t(`relations.${person.relationKey}`)}
                                {active ? ` · ${t("peopleTab.assignedCount", { count })}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {active && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  acceptance === "accepted"
                                    ? "bg-emerald-500/15 text-emerald-700"
                                    : "bg-amber-500/15 text-amber-800"
                                }`}
                              >
                                {t(`peopleTab.status.${acceptance}`)}
                              </span>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant={active ? "outline" : "secondary"}
                              onClick={() => toggleBeneficiaryPerson(person.id)}
                              className="h-8 rounded-lg text-xs"
                            >
                              {active ? t("peopleTab.remove") : t("peopleTab.addBeneficiary")}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Independent Trusted Quorum Verifiers */}
              <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-section font-semibold text-foreground">{t("peopleTab.verifiersTitle")}</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t("peopleTab.verifiersSubtitle")}</p>
                    </div>
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                      {state.trustedVerifierIds.length}
                    </span>
                  </div>

                  <p className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
                    {t("reviewerOnly")}
                  </p>

                  <div className="space-y-2.5">
                    {familyCandidates.map((person) => {
                      const isVerifier = state.trustedVerifierIds.includes(person.id);
                      const isBeneficiary = state.beneficiaryIds.includes(person.id);
                      return (
                        <div
                          key={person.id}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                            isVerifier ? "border-primary/40 bg-primary-soft/35" : "border-border/75 bg-background/50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="relative size-10 overflow-hidden rounded-full bg-primary-soft ring-2 ring-border/70">
                              {person.portrait && (
                                <Image src={person.portrait} alt={person.name} fill sizes="40px" className="object-cover" />
                              )}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-foreground">{person.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {t(`relations.${person.relationKey}`)}
                                {isBeneficiary ? ` · ${t("peopleTab.beneficiaryConflict")}` : ""}
                              </p>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant={isVerifier ? "outline" : "secondary"}
                            disabled={isBeneficiary}
                            onClick={() => toggleTrustedVerifier(person.id)}
                            className="h-8 rounded-lg text-xs"
                          >
                            {isVerifier ? t("peopleTab.remove") : t("peopleTab.appointVerifier")}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 3: SAFETY & PROTOCOL */}
          <TabsContent value="safety" className="mt-0">
            <VaultSafetyTab
              state={state}
              onHeartbeatCheckIn={handleHeartbeatCheckIn}
              onChangeHeartbeatDays={(days) => updateDeathVault((curr) => ({ ...curr, heartbeatDays: days }))}
              onChangeCoolingDays={(days) => updateDeathVault((curr) => ({ ...curr, coolingDays: days }))}
              onToggleFreeze={() =>
                updateDeathVault((curr) => ({
                  ...curr,
                  protocol: {
                    ...curr.protocol,
                    disputed: !curr.protocol.disputed,
                    coolingComplete: !curr.protocol.disputed ? false : curr.protocol.coolingComplete,
                  },
                }))
              }
              onOpenAccessKey={() => setAccessKeyOpen(true)}
            />
          </TabsContent>

          {/* TAB 4: TEST RELEASE FLOW */}
          <TabsContent value="simulate" className="mt-0">
            <VaultSimulationTab
              state={state}
              onUpdateProtocol={(updater) =>
                updateDeathVault((curr) => ({ ...curr, protocol: updater(curr.protocol) }))
              }
              onResetProtocol={() => {
                resetDeathVault();
                toast.success(t("simTab.resetToast"));
              }}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Modals */}
      <VaultItemDialog
        key={`${editingItem?.id || "new"}-${editorOpen ? "open" : "closed"}`}
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editingItem={editingItem}
        beneficiaryIds={state.beneficiaryIds}
        onSave={handleSaveItem}
      />

      <VaultReaderDialog
        item={readingItem}
        open={Boolean(readingItem)}
        onOpenChange={(open) => {
          if (!open) setReadingItem(null);
        }}
        canModify
        onEdit={openEditItem}
        onDelete={handleDeleteItem}
      />

      <AccessKeyDialog
        open={accessKeyOpen}
        onOpenChange={setAccessKeyOpen}
        accessKey={state.accessKey}
        vaultTitle={state.vaultTitle}
        onRotateKey={handleRotateAccessKey}
      />
    </main>
  );
}
