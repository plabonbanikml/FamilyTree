"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  KeyRound,
  Lock,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  VaultMemberAvatar,
  getCategoryMeta,
  normalizeAttachments,
} from "@/features/death-vault/public/client";

const TRIAGE_KEYS = ["contactDoctor", "notifyFamily", "reviewWishes", "secureDocs"];

export function BeneficiaryPortalTab({
  state,
  sessionUserName,
  beneficiaries,
  effectiveBeneficiaryId,
  onSelectBeneficiary,
  activeBeneficiary,
  activeBundle,
  checkedTriageSteps,
  keyInput,
  onKeyInputChange,
  keyError,
  onClearKeyError,
  onSetAcceptance,
  onUnlockWithAccessKey,
  onToggleTriage,
  onReadItem,
}) {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");

  if (beneficiaries.length === 0) {
    return (
      <Card className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
        <KeyRound className="mx-auto size-10 text-muted-foreground/60" />
        <p className="mt-3 text-sm font-semibold text-foreground">
          {t("noBeneficiariesAssigned")}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-foreground">
            {t("selectBeneficiaryLabel")}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t("selectMemberHint")}
          </p>
        </div>
        <Select
          value={effectiveBeneficiaryId}
          onValueChange={(val) => {
            onSelectBeneficiary(val);
            onClearKeyError();
          }}
        >
          <SelectTrigger className="w-full max-w-[18rem] rounded-xl text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {beneficiaries.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {activeBeneficiary && activeBundle && (
        <div className="space-y-5">
          <Card className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-primary-soft/50 p-5">
              <div className="flex items-center gap-3.5">
                <VaultMemberAvatar
                  person={activeBeneficiary}
                  sizeClass="size-14 rounded-2xl"
                  sizes="56px"
                  className="ring-2 ring-primary/30"
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("portalEyebrow", {
                      owner: sessionUserName || state.vaultTitle,
                    })}
                  </p>
                  <h2 className="text-lg font-bold text-foreground">
                    {activeBeneficiary.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("assignedItems", {
                      count: activeBundle.assignedCount ?? activeBundle.assigned.length,
                    })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(state.acceptances[activeBeneficiary.id] || "pending") !==
                "accepted" ? (
                  <>
                    <Button
                      size="sm"
                      className="rounded-xl"
                      onClick={() =>
                        onSetAcceptance(activeBeneficiary.id, "accepted")
                      }
                    >
                      {t("acceptRole")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() =>
                        onSetAcceptance(activeBeneficiary.id, "declined")
                      }
                    >
                      {t("declineRole")}
                    </Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
                    <CheckCircle2 className="size-4" />
                    {t("roleAccepted")}
                  </span>
                )}
              </div>
            </div>
          </Card>

          {activeBundle.requiresKeyUnlock ? (
            <Card className="mx-auto max-w-lg rounded-2xl border border-brand-accent/40 bg-surface shadow-xs">
              <CardContent className="space-y-4 p-6 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-accent-soft text-brand-accent-foreground">
                  <KeyRound aria-hidden="true" className="size-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-foreground">
                    {t("accessGate.title")}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("accessGate.desc", {
                      count: activeBundle.releasedCountBeforeKey,
                    })}
                  </p>
                </div>
                <form
                  onSubmit={(e) =>
                    onUnlockWithAccessKey(e, activeBeneficiary.id)
                  }
                  className="space-y-3"
                >
                  <Input
                    value={keyInput}
                    onChange={(e) => {
                      onKeyInputChange(e.target.value);
                      if (keyError) onClearKeyError();
                    }}
                    placeholder="FT-VAULT-XXXX-XXXX-XXXX"
                    className="rounded-xl text-center font-mono text-xs uppercase tracking-wider"
                  />
                  {keyError && (
                    <p className="text-xs font-medium text-destructive">
                      {keyError}
                    </p>
                  )}
                  <Button type="submit" className="w-full gap-1.5 rounded-xl">
                    <KeyRound aria-hidden="true" className="size-4" />
                    {t("accessGate.unlockBtn")}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : activeBundle.released.length > 0 ||
            activeBundle.pendingDateItems.length > 0 ||
            activeBundle.pendingManualItems.length > 0 ? (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-section font-semibold text-foreground">
                    {t("unlockedTitle")}
                  </h3>
                  <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success">
                    {activeBundle.released.length}
                  </span>
                </div>

                {activeBundle.released.length > 0 && (
                  <div className="grid gap-3.5 md:grid-cols-2">
                    {activeBundle.released.map((item) => {
                      const meta = getCategoryMeta(item.category);
                      const Icon = meta.icon;
                      const attachments = normalizeAttachments(item);
                      return (
                        <article
                          key={item.id}
                          className="flex flex-col justify-between rounded-2xl border border-success/35 bg-surface p-4 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                              >
                                <Icon className="size-3" />
                                {vaultT(`categories.${item.category}`)}
                              </span>
                              {item.priority === "immediate" && (
                                <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
                                  {vaultT("priorities.immediateShort")}
                                </span>
                              )}
                            </div>
                            <h4 className="mt-2.5 text-sm font-bold text-foreground">
                              {item.title}
                            </h4>
                            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                              {item.note}
                            </p>
                            {attachments.length > 0 && (
                              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1 text-[11px] font-medium text-foreground">
                                <Paperclip className="size-3 text-primary" />
                                {vaultT("attachmentsCount", {
                                  count: attachments.length,
                                })}
                              </p>
                            )}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onReadItem(item)}
                            className="mt-4 w-full gap-1.5 rounded-xl text-xs"
                          >
                            <Eye className="size-3.5" />
                            {t("openLetter")}
                          </Button>
                        </article>
                      );
                    })}
                  </div>
                )}

                {(activeBundle.pendingDateItems.length > 0 ||
                  activeBundle.pendingManualItems.length > 0) && (
                  <div className="space-y-2.5 rounded-2xl border border-border bg-secondary-surface/50 p-4">
                    <p className="text-xs font-bold text-foreground">
                      {t("pendingConditionsTitle")}
                    </p>
                    {activeBundle.pendingDateItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {item.title}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-medium text-primary">
                          <CalendarClock className="size-3" />
                          {t("unlocksOnDate", { date: item.releaseDate })}
                        </span>
                      </div>
                    ))}
                    {activeBundle.pendingManualItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3 text-xs"
                      >
                        <span className="font-semibold text-foreground">
                          {item.title}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-medium text-warning">
                          <ShieldCheck className="size-3" />
                          {t("awaitingManualQuorum")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <aside className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-warning-soft text-warning">
                    <ClipboardCheck className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {t("triage.title")}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {t("triage.subtitle")}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {TRIAGE_KEYS.map((key) => {
                    const done = checkedTriageSteps.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onToggleTriage(activeBeneficiary.id, key)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors ${
                          done
                            ? "border-success/35 bg-success-soft/50 text-muted-foreground line-through"
                            : "border-border bg-background/60 text-foreground hover:border-primary/40"
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 size-4 shrink-0 ${
                            done ? "text-success" : "text-muted-foreground/40"
                          }`}
                        />
                        <span>{t(`triage.steps.${key}`)}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>
            </div>
          ) : (
            <Card className="rounded-2xl border border-dashed border-border bg-surface shadow-2xs">
              <CardContent className="mx-auto max-w-lg space-y-4 p-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary-surface text-primary">
                  <Lock aria-hidden="true" className="size-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {t("sealedState.title")}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {!activeBundle.accepted
                      ? t("sealedState.needAccept")
                      : t("sealedState.protectedDesc", {
                          count: activeBundle.assignedCount ?? activeBundle.assigned.length,
                        })}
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
      )}
    </div>
  );
}
