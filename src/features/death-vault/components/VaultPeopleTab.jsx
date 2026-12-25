"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Lock, RotateCcw, Search, ShieldCheck, TreeDeciduous, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

export function VaultPeopleTab({
  state,
  members = [],
  isLockedByReport = false,
  onToggleBeneficiary,
  onReinviteBeneficiary,
  onToggleVerifier,
}) {
  const t = useTranslations("DeathVault");
  const [query, setQuery] = useState("");

  const independentCount = state.trustedVerifierIds.filter(
    (id) => !state.beneficiaryIds.includes(id),
  ).length;

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((person) => `${person.name} ${person.uid || ""}`.toLowerCase().includes(q));
  }, [members, query]);

  return (
    <div className="space-y-4">
      {isLockedByReport && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{t("peopleTab.lockedByReportNotice")}</p>
        </div>
      )}

      {members.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-border bg-surface shadow-2xs">
          <CardContent className="mx-auto max-w-lg space-y-4 p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Users aria-hidden="true" className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-foreground">{t("peopleTab.noLinkedMembersTitle")}</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("peopleTab.noLinkedMembersDesc", { space: state.spaceName || "Family Space" })}
              </p>
            </div>
            <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl">
              <Link href="/family-tree">
                <TreeDeciduous aria-hidden="true" className="size-4" />
                {t("onboarding.goToFamilyTree")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-2xs">
            <div className="relative min-w-[14rem] flex-1 max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("peopleTab.searchPlaceholder")}
                aria-label={t("peopleTab.searchPlaceholder")}
                className="h-9 rounded-xl pl-9 text-xs"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("peopleTab.showingCount", { shown: filteredMembers.length, total: members.length })}
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Designated Beneficiaries */}
            <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-section font-semibold text-foreground">
                      {t("peopleTab.beneficiariesTitle")}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("peopleTab.beneficiariesSubtitle")}
                    </p>
                  </div>
                  <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success">
                    {state.beneficiaryIds.length}
                  </span>
                </div>

                {filteredMembers.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t("peopleTab.noSearchMatches")}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredMembers.map((person) => {
                      const active = state.beneficiaryIds.includes(person.id);
                      const count = state.items.filter(
                        (item) => Array.isArray(item.beneficiaries) && item.beneficiaries.includes(person.id),
                      ).length;
                      const acceptance = state.acceptances[person.id] || "pending";
                      const isVerifier = state.trustedVerifierIds.includes(person.id);

                      return (
                        <div
                          key={person.id}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                            active ? "border-success/40 bg-success-soft/45" : "border-border bg-background/50"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <VaultMemberAvatar person={person} sizeClass="size-10" sizes="40px" className="ring-2 ring-border" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-foreground">{person.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {active ? t("peopleTab.assignedCount", { count }) : person.uid || t("peopleTab.linkedMember")}
                                {isVerifier ? ` · ${t("peopleTab.verifierRoleHint")}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {active && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  acceptance === "accepted"
                                    ? "bg-success-soft text-success"
                                    : acceptance === "declined"
                                      ? "bg-destructive/10 text-destructive"
                                      : "bg-warning-soft text-warning"
                                }`}
                              >
                                {t(`peopleTab.status.${acceptance}`)}
                              </span>
                            )}
                            {active && acceptance === "declined" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isLockedByReport}
                                onClick={() => onReinviteBeneficiary?.(person.id)}
                                className="h-8 gap-1 rounded-lg px-2 text-xs text-primary hover:bg-primary-soft/60"
                              >
                                <RotateCcw aria-hidden="true" className="size-3" />
                                {t("peopleTab.reinviteBtn")}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              disabled={isLockedByReport}
                              variant={active ? "outline" : "secondary"}
                              onClick={() => onToggleBeneficiary(person.id)}
                              className="h-8 rounded-lg text-xs"
                            >
                              {active ? t("peopleTab.remove") : t("peopleTab.addBeneficiary")}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {t("peopleTab.removalNote")}
                </p>
              </CardContent>
            </Card>

            {/* Independent Trusted Verifiers (NO Separate Reviewer Role) */}
            <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-section font-semibold text-foreground">
                      {t("peopleTab.verifiersTitle")}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("peopleTab.verifiersSubtitle")}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      independentCount >= 2
                        ? "bg-success-soft text-success"
                        : "bg-warning-soft text-warning"
                    }`}
                  >
                    <ShieldCheck aria-hidden="true" className="size-3.5" />
                    {independentCount} / 2
                  </span>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-brand-accent/35 bg-warning-soft/65 px-3.5 py-2.5 text-[11px] leading-relaxed text-warning">
                  <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <p>{t("reviewerOnly")}</p>
                </div>

                {filteredMembers.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t("peopleTab.noSearchMatches")}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredMembers.map((person) => {
                      const isVerifier = state.trustedVerifierIds.includes(person.id);
                      const isBeneficiary = state.beneficiaryIds.includes(person.id);

                      return (
                        <div
                          key={person.id}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                            isVerifier ? "border-primary/40 bg-primary-soft/45" : "border-border bg-background/50"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <VaultMemberAvatar person={person} sizeClass="size-10" sizes="40px" className="ring-2 ring-border" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-foreground">{person.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {isBeneficiary
                                  ? t("peopleTab.beneficiaryConflict")
                                  : isVerifier
                                    ? t("peopleTab.independentVerifierLabel")
                                    : person.uid || t("peopleTab.linkedMember")}
                              </p>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant={isVerifier ? "outline" : "secondary"}
                            disabled={isBeneficiary || isLockedByReport}
                            onClick={() => onToggleVerifier(person.id)}
                            className="h-8 rounded-lg text-xs"
                          >
                            {isVerifier ? t("peopleTab.remove") : t("peopleTab.appointVerifier")}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
