"use client";

import { useLocale, useTranslations } from "next-intl";
import { Search, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatNumber } from "@/features/memorial/utils";
import { MemorialMemberAvatar } from "@/features/memorial/components/MemorialMemberAvatar";

export function MemorialVerifiersCard({
  members,
  filteredMembers,
  verifierIds,
  verifierQuery,
  onVerifierQueryChange,
  isLocked,
  onToggleVerifier,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {t("consent.verifiersTitle")}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("consent.verifiersDesc")}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
              verifierIds.length >= 2
                ? "bg-success-soft text-success"
                : "bg-warning-soft text-warning"
            }`}
          >
            <ShieldCheck className="size-3.5" />
            {t("consent.quorumCount", {
              count: formatNumber(verifierIds.length, locale),
            })}
          </span>
        </div>

        {members.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
            {t("consent.noLinkedMembers")}
          </p>
        ) : (
          <>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={verifierQuery}
                onChange={(e) => onVerifierQueryChange(e.target.value)}
                placeholder={t("consent.searchVerifiersPlaceholder")}
                aria-label={t("consent.searchVerifiersPlaceholder")}
                className="h-9 rounded-xl pl-9 text-xs"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {filteredMembers.map((person) => {
                const selected = verifierIds.includes(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={isLocked}
                    aria-pressed={selected}
                    onClick={() => onToggleVerifier(person.id)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? "border-primary bg-primary-soft/50 text-foreground"
                        : "border-border bg-background/60 text-foreground hover:border-primary/40"
                    }`}
                  >
                    <MemorialMemberAvatar
                      person={person}
                      sizeClass="size-9"
                      sizes="36px"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-snug text-foreground">
                        {person.name}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {selected
                          ? t("consent.selectedVerifier")
                          : person.uid || t("consent.linkedMember")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
