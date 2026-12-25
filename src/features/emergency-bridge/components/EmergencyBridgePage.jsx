"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Plus,
  QrCode,
  RefreshCw,
  ScanFace,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmergencyBridge } from "@/features/emergency-bridge/hooks/useEmergencyBridge";
import { BridgeCardTab } from "@/features/emergency-bridge/components/BridgeCardTab";
import { BridgeAutomationTab } from "@/features/emergency-bridge/components/BridgeAutomationTab";
import { BridgeMedicalSettingsTab } from "@/features/emergency-bridge/components/BridgeMedicalSettingsTab";
import { BridgeScanLogTab } from "@/features/emergency-bridge/components/BridgeScanLogTab";
import { CreateBridgeCardDialog } from "@/features/emergency-bridge/components/CreateBridgeCardDialog";

export function EmergencyBridgePage() {
  const t = useTranslations("EmergencyBridge");
  const format = useFormatter();
  const ws = useEmergencyBridge();

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-4 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {ws.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={ws.loadCards}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("retry")}
          </Button>
        </div>
      )}

      {ws.effectiveLoading && ws.cards.length === 0 ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      ) : !ws.card ? (
        <section className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <QrCode aria-hidden="true" className="mx-auto size-10 text-primary/70" />
          <h2 className="mt-3 text-card-heading font-semibold text-foreground">
            {t("emptyTitle")}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-caption text-muted-foreground">
            {t("emptyDescription")}
          </p>
          <Button
            type="button"
            className="mt-5 rounded-xl"
            onClick={() => ws.setCreateOpen(true)}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("createCardButton")}
          </Button>
        </section>
      ) : (
        <Tabs value={ws.tab} onValueChange={ws.setTab} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-secondary-surface/80 p-1 lg:w-auto">
              <TabsTrigger value="card" className="rounded-lg px-3 py-1.5 text-xs font-semibold">
                <QrCode aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.card")}
              </TabsTrigger>
              <TabsTrigger value="automation" className="rounded-lg px-3 py-1.5 text-xs font-semibold">
                <ScanFace aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.automation")}
              </TabsTrigger>
              <TabsTrigger value="settings" className="rounded-lg px-3 py-1.5 text-xs font-semibold">
                <SlidersHorizontal aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.settings")}
              </TabsTrigger>
              <TabsTrigger value="scans" className="rounded-lg px-3 py-1.5 text-xs font-semibold">
                <Activity aria-hidden="true" className="mr-1.5 size-3.5" />
                {t("tabs.scans", { count: format.number(ws.logs.length) })}
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-1.5">
              {ws.cards.map((member) => (
                <Button
                  key={member.id}
                  type="button"
                  size="sm"
                  variant={member.id === ws.card.id ? "default" : "outline"}
                  onClick={() => ws.setSelectedId(member.id)}
                  className="h-8 rounded-xl px-3 text-xs"
                >
                  {member.personName.split(" ")[0]}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-xl px-2.5 text-xs"
                onClick={() => ws.setCreateOpen(true)}
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {t("addCardShort")}
              </Button>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 rounded-xl border-destructive/30 bg-destructive/10 text-xs font-semibold text-destructive hover:bg-destructive/15"
              >
                <Link href="/bridge/identify">
                  <ScanFace aria-hidden="true" className="size-3.5" />
                  {t("photoId.openPortalShort")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          <TabsContent value="card" className="mt-0">
            <BridgeCardTab
              card={ws.card}
              publicPath={ws.publicPath}
              publicUrl={ws.publicUrl}
              copied={ws.copied}
              saving={ws.saving}
              onCopyLink={ws.handleCopyLink}
              onUpdateCard={ws.updateCard}
              onRotateToken={ws.handleRotateToken}
              onReload={ws.loadCards}
            />
          </TabsContent>

          <TabsContent value="automation" className="mt-0">
            <BridgeAutomationTab
              card={ws.card}
              saving={ws.saving}
              onUpdateCard={ws.updateCard}
              onEnrollPhoto={ws.handleEnrollReferencePhoto}
              onRemovePhoto={ws.handleDeleteReferencePhoto}
            />
          </TabsContent>

          <TabsContent value="settings" className="mt-0">
            <BridgeMedicalSettingsTab
              card={ws.card}
              medicalDraft={ws.medicalDraft}
              onMedicalDraftChange={ws.setMedicalDraft}
              saving={ws.saving}
              onUpdateCard={ws.updateCard}
            />
          </TabsContent>

          <TabsContent value="scans" className="mt-0">
            <BridgeScanLogTab
              logs={ws.logs}
              activeLog={ws.activeLog}
              selectedLogId={ws.selectedLogId}
              onSelectLog={ws.setSelectedLogId}
              saving={ws.saving}
              onTestScan={ws.handleTestScan}
            />
          </TabsContent>
        </Tabs>
      )}

      <CreateBridgeCardDialog
        open={ws.createOpen}
        onOpenChange={ws.setCreateOpen}
        newCard={ws.newCard}
        onNewCardChange={ws.setNewCard}
        familyNames={ws.familyNames}
        saving={ws.saving}
        onSubmit={ws.handleCreateCard}
      />
    </main>
  );
}
