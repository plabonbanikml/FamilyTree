"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Archive, ArrowRight, CheckCircle2, Clock3, KeyRound, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const INCOMING_VAULTS = [
  {
    id: "vault-sami",
    ownerName: "Sami Hasan",
    relation: "Brother",
    portrait: "/images/family/Ahsan_Habib_gen3.jpg",
    assignedItems: 3,
    status: "sealed",
    invitation: "pending",
  },
  {
    id: "vault-amina",
    ownerName: "Amina Rahman",
    relation: "Mother",
    portrait: "/images/family/Aysha_foyez_gen2.jpg",
    assignedItems: 2,
    status: "sealed",
    invitation: "accepted",
  },
];

const MY_BENEFICIARIES = [
  {
    id: "tara",
    name: "Tara Hasan",
    relation: "Sister",
    portrait: "/images/family/sufia_hayder_gen3.jpg",
    itemsCount: 2,
    accepted: true,
  },
  {
    id: "nila",
    name: "Nila Hasan",
    relation: "Sister",
    portrait: "/images/family/Rukhsana_ahmed_gen3.jpg",
    itemsCount: 2,
    accepted: false,
  },
];

export function BeneficiaryAccessPage() {
  const t = useTranslations("BeneficiaryAccess");
  const [vaults, setVaults] = useState(INCOMING_VAULTS);

  const pendingCount = vaults.filter((v) => v.invitation === "pending").length;
  const acceptedCount = vaults.filter((v) => v.invitation === "accepted").length;

  function respondInvitation(id, decision) {
    setVaults((prev) => prev.map((v) => (v.id === id ? { ...v, invitation: decision } : v)));
    toast.success(decision === "accepted" ? t("acceptedToast") : t("declinedToast"));
  }

  return (
    <main id="main-content" className="min-w-0 space-y-6">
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
            </div>
            <p className="mt-0.5 max-w-2xl text-caption text-muted-foreground">{t("description")}</p>
          </div>
        </div>
        <Button asChild variant="outline" className="gap-1.5 rounded-xl">
          <Link href="/death-vault">
            <Archive aria-hidden="true" className="size-4" />
            {t("openDeathVault")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
      </header>

      {/* Summary Stats */}
      <section className="grid gap-3 sm:grid-cols-3">
        <Card className="rounded-2xl border border-border/80 bg-surface shadow-2xs">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">{vaults.length}</p>
              <p className="text-caption text-muted-foreground">{t("stats.assignedVaults")}</p>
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
      </section>

      {/* Main 2-Column Content */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.9fr)]">
        {/* Vaults Where You Are a Beneficiary */}
        <section className="space-y-3 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
          <div>
            <h2 className="text-section font-semibold text-foreground">{t("incomingTitle")}</h2>
            <p className="mt-0.5 text-caption text-muted-foreground">{t("incomingSubtitle")}</p>
          </div>
          <div className="space-y-3">
            {vaults.map((vault) => (
              <article
                key={vault.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/75 bg-background/60 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/20">
                    <Image src={vault.portrait} alt={vault.ownerName} fill sizes="48px" className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {t("vaultOf", { name: vault.ownerName })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {vault.relation} · {t("assignedItems", { count: vault.assignedItems })}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <Lock aria-hidden="true" className="size-3" />
                      {t("statusSealed")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {vault.invitation === "pending" ? (
                    <>
                      <Button size="sm" className="rounded-lg" onClick={() => respondInvitation(vault.id, "accepted")}>
                        {t("acceptRole")}
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-lg" onClick={() => respondInvitation(vault.id, "declined")}>
                        {t("declineRole")}
                      </Button>
                    </>
                  ) : vault.invitation === "accepted" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      {t("roleAccepted")}
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                      {t("roleDeclined")}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* People Named in Your Vault */}
        <aside className="space-y-3 rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs">
          <div>
            <h2 className="text-section font-semibold text-foreground">{t("myBeneficiariesTitle")}</h2>
            <p className="mt-0.5 text-caption text-muted-foreground">{t("myBeneficiariesSubtitle")}</p>
          </div>
          <div className="space-y-2.5">
            {MY_BENEFICIARIES.map((person) => (
              <div
                key={person.id}
                className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-3"
              >
                <div className="relative size-10 shrink-0 overflow-hidden rounded-full ring-2 ring-border">
                  <Image src={person.portrait} alt={person.name} fill sizes="40px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{person.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {person.relation} · {t("assignedItems", { count: person.itemsCount })}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    person.accepted
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {person.accepted ? t("roleAccepted") : t("pendingBadge")}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
