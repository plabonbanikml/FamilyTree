"use client";

import { useTranslations } from "next-intl";
import {
  Clock3,
  Eye,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  VaultMemberAvatar,
  getBeneficiaryItems,
} from "@/features/death-vault/public/client";

export function BeneficiaryOverviewTab({
  state,
  beneficiaries,
  verifiers,
  acceptedCount,
  pendingCount,
  quorumCount,
  onOpenBeneficiary,
  onOpenVerifier,
}) {
  const t = useTranslations("BeneficiaryAccess");

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {typeof state.assignedItemCount === "number"
                  ? Math.max(state.items.length, state.assignedItemCount)
                  : state.items.length}
              </p>
              <p className="text-caption text-muted-foreground">
                {t("stats.sealedItems")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
              <UserCheck aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {acceptedCount}
              </p>
              <p className="text-caption text-muted-foreground">
                {t("stats.activeDesignations")}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
              <Clock3 aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {pendingCount}
              </p>
              <p className="text-caption text-muted-foreground">
                {t("stats.pendingInvitations")}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.9fr)]">
        <div className="space-y-5">
          <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
            <div>
              <h2 className="text-section font-semibold text-foreground">
                {t("myBeneficiariesTitle")}
              </h2>
              <p className="mt-0.5 text-caption text-muted-foreground">
                {t("myBeneficiariesSubtitle")}
              </p>
            </div>
            {beneficiaries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                {t("noBeneficiariesAssigned")}
              </p>
            ) : (
              <div className="space-y-3">
                {beneficiaries.map((person) => {
                  const bundle = getBeneficiaryItems(state, person.id);
                  const assignedCount =
                    typeof state.assignedItemCount === "number"
                      ? Math.max(bundle.assigned.length, state.assignedItemCount)
                      : bundle.assigned.length;
                  const acceptance = state.acceptances[person.id] || "pending";
                  return (
                    <article
                      key={person.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background/60 p-4"
                    >
                      <div className="flex items-center gap-3">
                        <VaultMemberAvatar
                          person={person}
                          sizeClass="size-12"
                          sizes="48px"
                          className="ring-2 ring-primary/20"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground">
                            {person.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t("assignedItems", {
                              count: assignedCount,
                            })}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                acceptance === "accepted"
                                  ? "bg-success-soft text-success"
                                  : acceptance === "declined"
                                    ? "bg-destructive/10 text-destructive"
                                    : "bg-warning-soft text-warning"
                              }`}
                            >
                              {acceptance === "accepted"
                                ? t("roleAccepted")
                                : acceptance === "declined"
                                  ? t("roleDeclined")
                                  : t("pendingBadge")}
                            </span>
                            {bundle.released.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[11px] font-semibold text-success-foreground">
                                <Sparkles className="size-3" />
                                {t("unlockedCount", {
                                  count: bundle.released.length,
                                })}
                              </span>
                            )}
                            {bundle.requiresKeyUnlock && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-accent-foreground">
                                <KeyRound className="size-3" />
                                {t("accessGate.badge")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenBeneficiary(person.id)}
                        className="gap-1.5 rounded-xl text-xs"
                      >
                        <Eye className="size-3.5" />
                        {t("openPortal")}
                      </Button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-section font-semibold text-foreground">
                  {t("verifiersSectionTitle")}
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  {t("verifiersSectionSubtitle")}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                <Users className="size-3.5" />
                {quorumCount} / 2
              </span>
            </div>

            {verifiers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                {t("noVerifiersAssigned")}
              </p>
            ) : (
              <div className="space-y-2.5">
                {verifiers.map((person) => {
                  const vote = state.protocol?.confirmations?.find(
                    (c) => c.personId === person.id
                  )?.status;
                  return (
                    <article
                      key={person.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <VaultMemberAvatar
                          person={person}
                          sizeClass="size-10"
                          sizes="40px"
                        />
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {person.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {vote
                              ? t(`verifierVote.${vote}`)
                              : t("verifierVote.awaiting")}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenVerifier(person.id)}
                        className="gap-1.5 rounded-xl text-xs"
                      >
                        <ShieldCheck className="size-3.5" />
                        {t("openVerifierPortal")}
                      </Button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <h2 className="text-section font-semibold text-foreground">
            {t("howItWorks.title")}
          </h2>
          <ol className="space-y-3 text-xs">
            {["step1", "step2", "step3"].map((step, idx) => (
              <li key={step} className="flex gap-3 rounded-xl bg-secondary-surface/65 p-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  {idx + 1}
                </span>
                <div>
                  <p className="font-bold text-foreground">
                    {t(`howItWorks.${step}Title`)}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-muted-foreground">
                    {t(`howItWorks.${step}Desc`)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
