"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  BookHeart,
  HeartPulse,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatNumber } from "@/features/memorial/utils";
import { useMemorialWorkspace } from "@/features/memorial/hooks/useMemorialWorkspace";
import { MemorialOnboardingCard } from "@/features/memorial/components/MemorialOnboardingCard";
import { MemorialArchiveTab } from "@/features/memorial/components/MemorialArchiveTab";
import { ArchiveItemDialog } from "@/features/memorial/components/ArchiveItemDialog";
import { ArchiveReaderDialog } from "@/features/memorial/components/ArchiveReaderDialog";
import { MemorialConsentTab } from "@/features/memorial/components/MemorialConsentTab";
import { FamilyMemorialView } from "@/features/memorial/components/FamilyMemorialView";
import { MemorialProtocolInbox } from "@/features/memorial/components/MemorialProtocolInbox";

export function MemorialPage() {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const ws = useMemorialWorkspace();

  if (!ws.sessionUserId || !ws.state.memorialCreated) {
    return (
      <main id="main-content" className="min-w-0 space-y-5 py-4">
        <MemorialProtocolInbox
          key={ws.sessionUserId || "signed-out"}
          sessionUserId={ws.sessionUserId}
          sessionPending={ws.sessionPending}
        />
        <MemorialOnboardingCard
          sessionUserId={ws.sessionUserId}
          sessionUserName={ws.sessionUserName}
          sessionPending={ws.sessionPending}
          loading={ws.loading}
          error={ws.error}
          onRetry={ws.retry}
          spaces={ws.spaces}
          onCreateArchive={ws.handleCreateArchive}
        />
      </main>
    );
  }

  const stageBadgeClass =
    ws.stage === "frozen"
      ? "bg-destructive/10 text-destructive"
      : ws.stage === "published"
        ? "bg-success-soft text-success"
        : ws.stage === "cooling" || ws.stage === "verifying"
          ? "bg-warning-soft text-warning"
          : "bg-primary-soft text-primary";

  return (
    <main id="main-content" className="min-w-0 space-y-5 pb-8">
      <MemorialProtocolInbox
        key={ws.sessionUserId || "signed-out"}
        sessionUserId={ws.sessionUserId}
        sessionPending={ws.sessionPending}
      />
      {(ws.stage === "verifying" || ws.stage === "cooling") && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3.5 text-xs text-destructive">
          <div className="flex items-start gap-2.5">
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-bold">{t("alert.title")}</p>
              <p className="mt-0.5 text-[11px] opacity-90">{t("alert.desc")}</p>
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
            {t("sim.freezeAliveBtn")}
          </Button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4 bg-primary-soft/45 px-5 py-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stageBadgeClass}`}>
                <ShieldCheck aria-hidden="true" className="size-3" />
                {t(`stages.${ws.stage}`)}
              </span>
              {ws.state.spaceName && (
                <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {ws.state.spaceName}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {ws.state.displayName}
            </h1>
            {ws.state.epitaph && (
              <p className="max-w-2xl text-xs italic text-muted-foreground">
                “{ws.state.epitaph}”
              </p>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            disabled={ws.isLocked}
            className="h-9 shrink-0 gap-1.5 rounded-xl px-4 text-xs"
            onClick={() => {
              ws.setEditingItem(null);
              ws.setDialogOpen(true);
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("actions.addMemory")}
          </Button>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-border border-t border-border sm:grid-cols-4 sm:divide-y-0">
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("heroStats.total")}
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-foreground">
              {formatNumber(ws.stats.total, locale)}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("heroStats.consented")}
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-success">
              {formatNumber(ws.stats.memorialCount, locale)}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("heroStats.aiOpted")}
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-primary">
              {formatNumber(ws.stats.aiCount, locale)}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("heroStats.verifiers")}
            </p>
            <p
              className={`mt-0.5 text-lg font-bold tabular-nums ${
                ws.state.consent.verifierIds.length >= 2
                  ? "text-success"
                  : "text-warning"
              }`}
            >
              {formatNumber(ws.state.consent.verifierIds.length, locale)} /{" "}
              {formatNumber(2, locale)}
            </p>
          </div>
        </div>
      </section>

      <Tabs value={ws.tab} onValueChange={ws.setTab} className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl bg-secondary-surface/80 p-1 sm:inline-flex sm:w-auto">
          <TabsTrigger value="archive" className="gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold sm:px-3.5 sm:text-xs">
            <BookHeart aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{t("tabs.archiveShort")}</span>
          </TabsTrigger>
          <TabsTrigger value="consent" className="gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold sm:px-3.5 sm:text-xs">
            <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{t("tabs.consentShort")}</span>
          </TabsTrigger>
          <TabsTrigger value="family" className="gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold sm:px-3.5 sm:text-xs">
            <Users aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{t("tabs.familyShort")}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="archive" className="mt-0">
          <MemorialArchiveTab
            state={ws.state}
            stats={ws.stats}
            isLocked={ws.isLocked}
            filteredItems={ws.filteredItems}
            query={ws.query}
            onQueryChange={ws.setQuery}
            categoryFilter={ws.categoryFilter}
            onCategoryFilterChange={ws.setCategoryFilter}
            visibilityFilter={ws.visibilityFilter}
            onVisibilityFilterChange={ws.setVisibilityFilter}
            sortBy={ws.sortBy}
            onSortByChange={ws.setSortBy}
            onOpenPrompt={ws.openPromptDialog}
            onAddMemory={() => {
              ws.setEditingItem(null);
              ws.setDialogOpen(true);
            }}
            onReadItem={ws.setReadingItem}
            onEditItem={(item) => {
              ws.setEditingItem(item);
              ws.setDialogOpen(true);
            }}
            onRequestDeleteItem={ws.setPendingDeleteItem}
            onToggleMemorial={ws.toggleItemMemorial}
            onToggleAi={ws.toggleItemAi}
          />
        </TabsContent>

        <TabsContent value="consent" className="mt-0">
          <MemorialConsentTab
            state={ws.state}
            members={ws.members}
            spaces={ws.spaces}
            isLocked={ws.isLocked}
            ownerName={ws.state.displayName || ws.sessionUserName || "Owner"}
            onUpdateState={ws.updateMemorialState}
            onSwitchSpace={ws.handleSwitchSpace}
            onDeleteArchive={ws.handleDeleteArchive}
            onOpenPublishedMemorial={() => ws.setTab("family")}
          />
        </TabsContent>

        <TabsContent value="family" className="mt-0">
          {ws.stage === "published" ? (
            <FamilyMemorialView
              key={`${ws.state.spaceId}-${ws.state.displayName}`}
              memorial={ws.state}
              sessionUserId={ws.sessionUserId}
              sessionUserName={ws.sessionUserName}
              canModerate
              onToggleCandle={ws.handleToggleCandle}
              onAddTribute={ws.handleAddTribute}
              onDeleteTribute={ws.handleDeleteTribute}
            />
          ) : (
            <Card className="rounded-2xl border border-dashed border-border bg-surface shadow-2xs">
              <CardContent className="mx-auto max-w-lg space-y-4 p-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary-surface text-primary">
                  <Lock aria-hidden="true" className="size-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-foreground">
                    {t("family.sealedTitle")}
                  </h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("family.sealedDesc")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => ws.setTab("consent")}
                  className="rounded-xl text-xs"
                >
                  {t("family.goToConsentBtn")}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <ArchiveItemDialog
        key={`${ws.dialogOpen ? "open" : "closed"}-${ws.editingItem?.id || ws.editingItem?.title || "new"}`}
        open={ws.dialogOpen}
        onOpenChange={ws.setDialogOpen}
        initialItem={ws.editingItem}
        onSave={ws.handleSaveItem}
      />

      <ArchiveReaderDialog
        item={ws.readingItem}
        open={Boolean(ws.readingItem)}
        onOpenChange={(open) => {
          if (!open) ws.setReadingItem(null);
        }}
        canModify={!ws.isLocked}
        onEdit={(item) => {
          ws.setEditingItem(item);
          ws.setDialogOpen(true);
        }}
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
            <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={ws.handleConfirmDeleteItem}>
              {t("reader.deleteBtn")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
