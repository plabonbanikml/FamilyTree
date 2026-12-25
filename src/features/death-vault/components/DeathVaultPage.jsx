"use client";

import { useTranslations } from "next-intl";
import {
  Archive,
  FlaskConical,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeathVaultWorkspace } from "@/features/death-vault/hooks/useDeathVaultWorkspace";
import { VaultOnboardingCard } from "@/features/death-vault/components/VaultOnboardingCard";
import { VaultHeader } from "@/features/death-vault/components/VaultHeader";
import { VaultItemsTab } from "@/features/death-vault/components/VaultItemsTab";
import { VaultItemDialog } from "@/features/death-vault/components/VaultItemDialog";
import { VaultReaderDialog } from "@/features/death-vault/components/VaultReaderDialog";
import { VaultLockScreen } from "@/features/death-vault/components/VaultLockScreen";
import { AccessKeyDialog } from "@/features/death-vault/components/AccessKeyDialog";
import { VaultPeopleTab } from "@/features/death-vault/components/VaultPeopleTab";
import { VaultSafetyTab } from "@/features/death-vault/components/VaultSafetyTab";
import { VaultSimulationTab } from "@/features/death-vault/components/VaultSimulationTab";

export function DeathVaultPage() {
  const t = useTranslations("DeathVault");
  const ws = useDeathVaultWorkspace();

  if (!ws.sessionUserId || !ws.state.vaultCreated) {
    return (
      <main id="main-content" className="min-w-0 py-4">
        <VaultOnboardingCard
          sessionUserId={ws.sessionUserId}
          sessionUserName={ws.sessionUserName}
          sessionPending={ws.sessionPending}
          loading={ws.loading}
          error={ws.error}
          onRetry={ws.retry}
          spaces={ws.spaces}
          onCreateVault={ws.handleCreateVault}
        />
      </main>
    );
  }

  return (
    <main id="main-content" className="min-w-0 space-y-4">
      {(ws.stage === "verifying" || ws.stage === "cooling") && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3.5 text-xs text-destructive">
          <div className="flex items-start gap-2.5">
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-bold">{t("activeReportAlert.title")}</p>
              <p className="mt-0.5 text-[11px] opacity-90">{t("activeReportAlert.desc")}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={ws.handleDisputeAlive}
            className="gap-1.5 rounded-xl text-xs"
          >
            <HeartPulse aria-hidden="true" className="size-4" />
            {t("activeReportAlert.btn")}
          </Button>
        </div>
      )}

      {ws.locked && ws.state.hasPin ? (
        <VaultLockScreen
          itemCount={ws.state.items.length}
          failedAttempts={ws.state.pinFailedAttempts || 0}
          lockedUntil={ws.state.pinLockedUntil || null}
          onVerifyPin={ws.handleVerifyPin}
          onResetPinWithKey={ws.handleResetPinWithKey}
        />
      ) : (
        <Tabs value={ws.tab} onValueChange={ws.setTab} className="min-w-0 space-y-4">
          <VaultHeader
            state={ws.state}
            stage={ws.stage}
            lockedByReport={ws.lockedByReport}
            independentVerifierCount={ws.independentVerifierCount}
            overdueHeartbeat={ws.overdueHeartbeat}
            onOpenAccessKey={() => ws.setAccessKeyOpen(true)}
            onLockClick={ws.handleLockClick}
            onNewItem={() => ws.openNewItem(null)}
            onHeartbeatCheckIn={ws.handleHeartbeatCheckIn}
          />

          <TabsList aria-label={t("title")} className="h-auto flex-wrap rounded-xl bg-secondary-surface/80 p-1">
            <TabsTrigger value="vault" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
              <Archive className="size-3.5" />
              {t("tabs.vault")}
              <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary">
                {ws.state.items.length}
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

          <TabsContent value="vault" className="mt-0">
            <VaultItemsTab
              state={ws.state}
              members={ws.members}
              stage={ws.stage}
              lockedByReport={ws.lockedByReport}
              readiness={ws.readiness}
              filteredItems={ws.filteredItems}
              categoryCounts={ws.categoryCounts}
              query={ws.query}
              onQueryChange={ws.setQuery}
              categoryFilter={ws.categoryFilter}
              onCategoryFilterChange={ws.setCategoryFilter}
              statusFilter={ws.statusFilter}
              onStatusFilterChange={ws.setStatusFilter}
              sortBy={ws.sortBy}
              onSortByChange={ws.setSortBy}
              onNewItem={ws.openNewItem}
              onReadItem={ws.setReadingItem}
              onEditItem={ws.openEditItem}
              onRequestDeleteItem={ws.setPendingDeleteItem}
              onManualOwnerRelease={ws.handleManualOwnerRelease}
            />
          </TabsContent>

          <TabsContent value="people" className="mt-0">
            <VaultPeopleTab
              state={ws.state}
              members={ws.members}
              isLockedByReport={ws.lockedByReport}
              onToggleBeneficiary={ws.toggleBeneficiaryPerson}
              onReinviteBeneficiary={ws.handleReinviteBeneficiary}
              onToggleVerifier={ws.toggleTrustedVerifier}
            />
          </TabsContent>

          <TabsContent value="safety" className="mt-0">
            <VaultSafetyTab
              state={ws.state}
              spaces={ws.spaces}
              onHeartbeatCheckIn={ws.handleHeartbeatCheckIn}
              onChangeHeartbeatDays={ws.handleChangeHeartbeatDays}
              onChangeCoolingDays={ws.handleChangeCoolingDays}
              onToggleRequireAccessKey={ws.handleToggleRequireAccessKey}
              onSavePin={ws.handleSavePin}
              onToggleFreeze={ws.handleToggleFreeze}
              onOpenAccessKey={() => ws.setAccessKeyOpen(true)}
              onSwitchSpace={ws.handleSwitchSpace}
              onDeleteVault={ws.handleDeleteVault}
            />
          </TabsContent>

          <TabsContent value="simulate" className="mt-0">
            <VaultSimulationTab
              state={ws.simState}
              members={ws.members}
              ownerName={ws.sessionUserName || "Vault Owner"}
              onUpdateProtocol={ws.handleUpdateProtocol}
              onResetProtocol={ws.handleResetProtocol}
            />
          </TabsContent>
        </Tabs>
      )}

      <VaultItemDialog
        key={`${ws.editingItem?.id || ws.initialTemplate?.id || "new"}-${ws.editorOpen ? "open" : "closed"}`}
        open={ws.editorOpen}
        onOpenChange={(nextOpen) => {
          ws.setEditorOpen(nextOpen);
          if (!nextOpen) {
            ws.setEditingItem(null);
            ws.setInitialTemplate(null);
          }
        }}
        editingItem={ws.editingItem}
        initialTemplate={ws.initialTemplate}
        members={ws.members}
        beneficiaryIds={ws.state.beneficiaryIds}
        onSave={ws.handleSaveItem}
      />

      <VaultReaderDialog
        item={ws.readingItem}
        members={ws.members}
        open={Boolean(ws.readingItem)}
        onOpenChange={(open) => {
          if (!open) ws.setReadingItem(null);
        }}
        canModify={!ws.lockedByReport}
        onEdit={ws.openEditItem}
        onRequestDelete={(item) => ws.setPendingDeleteItem(item)}
      />

      <AlertDialog
        open={Boolean(ws.pendingDeleteItem)}
        onOpenChange={(open) => {
          if (!open) ws.setPendingDeleteItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirm.desc", { title: ws.pendingDeleteItem?.title || "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={ws.handleConfirmDeleteItem}>
              {t("deleteShort")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AccessKeyDialog
        open={ws.accessKeyOpen}
        onOpenChange={ws.setAccessKeyOpen}
        accessKey={ws.state.accessKey}
        vaultTitle={ws.state.vaultTitle}
        spaceName={ws.state.spaceName}
        trustedVerifiers={ws.trustedVerifiers}
        onRotateKey={ws.handleRotateAccessKey}
      />
    </main>
  );
}
