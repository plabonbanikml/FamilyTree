"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Eye,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  VaultReaderDialog,
  getBeneficiaryItems,
  getCategoryMeta,
  getPerson,
  getProtocolStage,
  updateDeathVault,
  useDeathVaultStore,
} from "@/features/death-vault/public/client";

const TRIAGE_KEYS = ["contactDoctor", "notifyFamily", "reviewWishes", "secureDocs"];

export function BeneficiaryAccessPage() {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");
  const state = useDeathVaultStore();

  const [activeView, setActiveView] = useState("overview");
  const [readingItem, setReadingItem] = useState(null);
  const [checkedTriage, setCheckedTriage] = useState(() => new Set());

  const stage = getProtocolStage(state);
  const beneficiaries = state.beneficiaryIds.map((id) => getPerson(id)).filter(Boolean);
  const acceptedCount = state.beneficiaryIds.filter((id) => state.acceptances[id] === "accepted").length;
  const pendingCount = state.beneficiaryIds.filter((id) => (state.acceptances[id] || "pending") === "pending").length;

  function setAcceptance(personId, decision) {
    updateDeathVault((current) => ({
      ...current,
      acceptances: { ...current.acceptances, [personId]: decision },
    }));
    toast.success(decision === "accepted" ? t("acceptedToast") : t("declinedToast"));
  }

  function toggleTriage(key) {
    setCheckedTriage((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const activePerson = activeView === "overview" ? null : getPerson(activeView);
  const activeBundle = activePerson ? getBeneficiaryItems(state, activePerson.id) : null;

  return (
    <main id="main-content" className="min-w-0 space-y-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600/12 text-emerald-700 dark:text-emerald-400">
            <KeyRound aria-hidden="true" className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{t("title")}</h1>
              <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {t("linkedBadge")}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  stage === "released"
                    ? "bg-emerald-500/15 text-emerald-700"
                    : stage === "frozen"
                      ? "bg-red-500/12 text-red-700"
                      : "bg-primary-soft text-primary"
                }`}
              >
                {vaultT(`stages.${stage}.badge`)}
              </span>
            </div>
            <p className="mt-0.5 max-w-2xl text-caption text-muted-foreground">{t("description")}</p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
          <Link href="/death-vault">
            <Archive aria-hidden="true" className="size-4" />
            {t("openDeathVault")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
      </header>

      {/* Perspective Switcher Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-surface p-2 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveView("overview")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
            activeView === "overview"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
          }`}
        >
          <ShieldCheck className="size-3.5" />
          {t("views.overview")}
        </button>

        {beneficiaries.map((person) => {
          const isSelected = activeView === person.id;
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => setActiveView(person.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-secondary-surface hover:text-foreground"
              }`}
            >
              <span className="relative size-5 overflow-hidden rounded-full bg-primary-soft">
                {person.portrait && (
                  <Image src={person.portrait} alt={person.name} fill sizes="20px" className="object-cover" />
                )}
              </span>
              {t("views.asBeneficiary", { name: person.name.split(" ")[0] })}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW MODE */}
      {activeView === "overview" ? (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
              <CardContent className="flex items-center gap-3.5 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-foreground">{state.items.length}</p>
                  <p className="text-caption text-muted-foreground">{t("stats.sealedItems")}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
              <CardContent className="flex items-center gap-3.5 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                  <UserCheck aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-foreground">{acceptedCount}</p>
                  <p className="text-caption text-muted-foreground">{t("stats.activeDesignations")}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
              <CardContent className="flex items-center gap-3.5 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  <Clock3 aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-foreground">{pendingCount}</p>
                  <p className="text-caption text-muted-foreground">{t("stats.pendingInvitations")}</p>
                </div>
              </CardContent>
            </Card>
          </section>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.9fr)]">
            {/* Live Synced Beneficiaries List */}
            <section className="space-y-3 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <div>
                <h2 className="text-section font-semibold text-foreground">{t("myBeneficiariesTitle")}</h2>
                <p className="mt-0.5 text-caption text-muted-foreground">{t("myBeneficiariesSubtitle")}</p>
              </div>
              <div className="space-y-3">
                {beneficiaries.map((person) => {
                  const bundle = getBeneficiaryItems(state, person.id);
                  const acceptance = state.acceptances[person.id] || "pending";
                  return (
                    <article
                      key={person.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/20">
                          {person.portrait && (
                            <Image src={person.portrait} alt={person.name} fill sizes="48px" className="object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground">{person.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {vaultT(`relations.${person.relationKey}`)} ·{" "}
                            {t("assignedItems", { count: bundle.assigned.length })}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                acceptance === "accepted"
                                  ? "bg-emerald-500/12 text-emerald-700"
                                  : acceptance === "declined"
                                    ? "bg-muted text-muted-foreground"
                                    : "bg-amber-500/15 text-amber-800"
                              }`}
                            >
                              {acceptance === "accepted"
                                ? t("roleAccepted")
                                : acceptance === "declined"
                                  ? t("roleDeclined")
                                  : t("pendingBadge")}
                            </span>
                            {bundle.released.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                <Sparkles className="size-3" />
                                {t("unlockedCount", { count: bundle.released.length })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveView(person.id)}
                        className="gap-1.5 rounded-xl text-xs"
                      >
                        <Eye className="size-3.5" />
                        {t("openPortal")}
                      </Button>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* How Synced Access Works */}
            <aside className="space-y-3 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
              <h2 className="text-section font-semibold text-foreground">{t("howItWorks.title")}</h2>
              <ol className="space-y-3 text-xs">
                {["step1", "step2", "step3"].map((step, idx) => (
                  <li key={step} className="flex gap-3 rounded-xl bg-secondary-surface/65 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-foreground">{t(`howItWorks.${step}Title`)}</p>
                      <p className="mt-0.5 leading-relaxed text-muted-foreground">{t(`howItWorks.${step}Desc`)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </>
      ) : (
        /* INDIVIDUAL BENEFICIARY PORTAL VIEW */
        activePerson &&
        activeBundle && (
          <div className="space-y-5">
            {/* Beneficiary Identity & Invitation Banner */}
            <Card className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-primary-soft/55 via-[#FAF7F2] to-emerald-50/45 p-5">
                <div className="flex items-center gap-3.5">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl ring-2 ring-primary/30">
                    {activePerson.portrait && (
                      <Image src={activePerson.portrait} alt={activePerson.name} fill sizes="56px" className="object-cover" />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("portalEyebrow", { owner: "Sami Hasan" })}
                    </p>
                    <h2 className="text-lg font-bold text-foreground">{activePerson.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {t("assignedItems", { count: activeBundle.assigned.length })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(state.acceptances[activePerson.id] || "pending") !== "accepted" ? (
                    <>
                      <Button size="sm" className="rounded-xl" onClick={() => setAcceptance(activePerson.id, "accepted")}>
                        {t("acceptRole")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setAcceptance(activePerson.id, "declined")}
                      >
                        {t("declineRole")}
                      </Button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="size-4" />
                      {t("roleAccepted")}
                    </span>
                  )}
                </div>
              </div>
            </Card>

            {/* Released vs Sealed Experience */}
            {activeBundle.released.length > 0 ? (
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
                {/* Unlocked Granular Items */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-section font-semibold text-foreground">{t("unlockedTitle")}</h3>
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      {activeBundle.released.length}
                    </span>
                  </div>
                  <div className="grid gap-3.5 md:grid-cols-2">
                    {activeBundle.released.map((item) => {
                      const meta = getCategoryMeta(item.category);
                      const Icon = meta.icon;
                      return (
                        <article
                          key={item.id}
                          className="flex flex-col justify-between rounded-2xl border border-emerald-200/80 bg-surface p-4 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                                <Icon className="size-3" />
                                {vaultT(`categories.${item.category}`)}
                              </span>
                              {item.priority === "immediate" && (
                                <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                                  {vaultT("priorities.immediateShort")}
                                </span>
                              )}
                            </div>
                            <h4 className="mt-2.5 text-sm font-bold text-foreground">{item.title}</h4>
                            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{item.note}</p>
                            {item.file && (
                              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1 text-[11px] font-medium text-foreground">
                                <FileText className="size-3.5 text-primary" />
                                {item.file.name}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setReadingItem(item)}
                            className="mt-4 w-full gap-1.5 rounded-xl text-xs"
                          >
                            <Eye className="size-3.5" />
                            {t("openLetter")}
                          </Button>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* Empathetic First-48-Hour Family Triage Checklist */}
                <aside className="space-y-3 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-orange-500/12 text-orange-700">
                      <ClipboardCheck className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{t("triage.title")}</h3>
                      <p className="text-[11px] text-muted-foreground">{t("triage.subtitle")}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {TRIAGE_KEYS.map((key) => {
                      const done = checkedTriage.has(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleTriage(key)}
                          className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors ${
                            done
                              ? "border-emerald-200 bg-emerald-50/50 text-muted-foreground line-through"
                              : "border-border/75 bg-background/60 text-foreground hover:border-primary/40"
                          }`}
                        >
                          <CheckCircle2 className={`mt-0.5 size-4 shrink-0 ${done ? "text-emerald-600" : "text-muted-foreground/40"}`} />
                          <span>{t(`triage.steps.${key}`)}</span>
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>
            ) : (
              /* Respectful Sealed Waiting State */
              <Card className="rounded-2xl border border-dashed border-border bg-surface shadow-2xs">
                <CardContent className="mx-auto max-w-lg space-y-4 p-8 text-center">
                  <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary-surface text-primary">
                    <Lock aria-hidden="true" className="size-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">{t("sealedState.title")}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {!activeBundle.accepted
                        ? t("sealedState.needAccept")
                        : t("sealedState.protectedDesc", { count: activeBundle.assigned.length })}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl text-xs">
                    <Link href="/death-vault">
                      {t("sealedState.testInVault")}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )
      )}

      <VaultReaderDialog
        item={readingItem}
        open={Boolean(readingItem)}
        onOpenChange={(open) => {
          if (!open) setReadingItem(null);
        }}
        canModify={false}
      />
    </main>
  );
}
