"use client";

import { useTranslations } from "next-intl";
import {
  Archive,
  ArrowRight,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VaultReaderDialog } from "@/features/death-vault/public/client";
import { useBeneficiaryAccess } from "@/features/beneficiary-access/hooks/useBeneficiaryAccess";
import { BeneficiaryOverviewTab } from "@/features/beneficiary-access/components/BeneficiaryOverviewTab";
import { BeneficiaryPortalTab } from "@/features/beneficiary-access/components/BeneficiaryPortalTab";
import { VerifierDutiesTab } from "@/features/beneficiary-access/components/VerifierDutiesTab";
import { ReportPassingDialog } from "@/features/beneficiary-access/components/ReportPassingDialog";

export function BeneficiaryAccessPage() {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");
  const ws = useBeneficiaryAccess();

  if (ws.sessionPending || ws.loading) {
    return (
      <main id="main-content" className="min-w-0 space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (!ws.sessionUserId) {
    return (
      <main id="main-content" className="min-w-0 py-4">
        <Card className="mx-auto max-w-xl rounded-2xl border border-border bg-surface shadow-xs">
          <CardContent className="space-y-5 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <LockKeyhole aria-hidden="true" className="size-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">
                {vaultT("onboarding.signInTitle")}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("signInDesc")}
              </p>
            </div>
            <Button asChild className="gap-1.5 rounded-xl">
              <Link href="/login">
                {vaultT("onboarding.signInBtn")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!ws.state.vaultCreated) {
    return (
      <main id="main-content" className="min-w-0 py-4">
        <Card className="mx-auto max-w-xl rounded-2xl border border-dashed border-border bg-surface shadow-xs">
          <CardContent className="space-y-5 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Archive aria-hidden="true" className="size-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">
                {t("emptyVaultTitle")}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("emptyVaultDesc")}
              </p>
            </div>
            <Button asChild className="gap-1.5 rounded-xl">
              <Link href="/death-vault">
                <Archive aria-hidden="true" className="size-4" />
                {t("openDeathVault")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const stageBadgeClass =
    ws.stage === "released"
      ? "bg-success-soft text-success"
      : ws.stage === "frozen"
        ? "bg-destructive/10 text-destructive"
        : ws.stage === "verifying" || ws.stage === "cooling"
          ? "bg-warning-soft text-warning"
          : "bg-primary-soft text-primary";

  return (
    <main id="main-content" className="min-w-0 space-y-5">
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4 bg-primary-soft/45 px-5 py-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stageBadgeClass}`}>
                {vaultT(`stages.${ws.stage}.badge`)}
              </span>
              {ws.state.spaceName && (
                <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {ws.state.spaceName}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {ws.state.vaultTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ws.canSubmitReport && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => ws.setReportOpen(true)}
                className="h-9 gap-1.5 rounded-xl border-brand-accent/45 bg-surface text-xs text-brand-accent-foreground hover:bg-brand-accent-soft"
              >
                <FileCheck2 aria-hidden="true" className="size-3.5" />
                {t("reportDialog.triggerBtn")}
              </Button>
            )}
            <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl bg-surface text-xs">
              <Link href="/death-vault">
                <Archive aria-hidden="true" className="size-4" />
                {t("openDeathVault")}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Tabs value={ws.portalTab} onValueChange={ws.setPortalTab} className="min-w-0 space-y-4">
        <TabsList aria-label={t("title")} className="h-auto flex-wrap rounded-xl bg-secondary-surface/80 p-1">
          <TabsTrigger value="overview" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
            <ShieldCheck className="size-3.5" />
            {t("portalTabs.overview")}
          </TabsTrigger>
          <TabsTrigger value="beneficiary" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
            <KeyRound className="size-3.5" />
            {t("portalTabs.beneficiary")}
            <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {ws.beneficiaries.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="verifiers" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
            <Users className="size-3.5" />
            {t("portalTabs.verifiers")}
            <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {ws.verifiers.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-0">
          <BeneficiaryOverviewTab
            state={ws.state}
            beneficiaries={ws.beneficiaries}
            verifiers={ws.verifiers}
            acceptedCount={ws.acceptedCount}
            pendingCount={ws.pendingCount}
            quorumCount={ws.quorumCount}
            onOpenBeneficiary={(id) => {
              ws.setSelectedBeneficiaryId(id);
              ws.setKeyError("");
              ws.setPortalTab("beneficiary");
            }}
            onOpenVerifier={(id) => {
              ws.setSelectedVerifierId(id);
              ws.setPortalTab("verifiers");
            }}
          />
        </TabsContent>

        <TabsContent value="beneficiary" className="mt-0">
          <BeneficiaryPortalTab
            state={ws.state}
            sessionUserName={ws.sessionUserName}
            beneficiaries={ws.beneficiaries}
            effectiveBeneficiaryId={ws.effectiveBeneficiaryId}
            onSelectBeneficiary={ws.setSelectedBeneficiaryId}
            activeBeneficiary={ws.activeBeneficiary}
            activeBundle={ws.activeBundle}
            checkedTriageSteps={ws.checkedTriageSteps}
            keyInput={ws.keyInput}
            onKeyInputChange={ws.setKeyInput}
            keyError={ws.keyError}
            onClearKeyError={() => ws.setKeyError("")}
            onSetAcceptance={ws.setAcceptance}
            onUnlockWithAccessKey={ws.handleUnlockWithAccessKey}
            onToggleTriage={ws.toggleTriage}
            onReadItem={ws.setReadingItem}
          />
        </TabsContent>

        <TabsContent value="verifiers" className="mt-0">
          <VerifierDutiesTab
            state={ws.state}
            stage={ws.stage}
            expired={ws.expired}
            verifiers={ws.verifiers}
            effectiveVerifierId={ws.effectiveVerifierId}
            onSelectVerifier={ws.setSelectedVerifierId}
            activeVerifier={ws.activeVerifier}
            reporter={ws.reporter}
            quorumCount={ws.quorumCount}
            manualItems={ws.manualItems}
            canSubmitReport={ws.canSubmitReport}
            onOpenReport={() => ws.setReportOpen(true)}
            onSetAcceptance={ws.setAcceptance}
            onVoteAsVerifier={ws.voteAsVerifier}
            onToggleManualApproval={ws.toggleManualApproval}
          />
        </TabsContent>
      </Tabs>

      <ReportPassingDialog
        open={ws.reportOpen}
        onOpenChange={ws.setReportOpen}
        members={ws.members}
        effectiveReporterId={ws.effectiveReporterId}
        onReporterChange={ws.setReportReporterId}
        reportEvidence={ws.reportEvidence}
        reportError={ws.reportError}
        onEvidenceSelect={ws.handleReportEvidenceSelect}
        onSubmit={ws.handleSubmitPassingReport}
      />

      <VaultReaderDialog
        item={ws.readingItem}
        members={ws.members}
        open={Boolean(ws.readingItem)}
        onOpenChange={(open) => {
          if (!open) ws.setReadingItem(null);
        }}
        canModify={false}
      />
    </main>
  );
}
