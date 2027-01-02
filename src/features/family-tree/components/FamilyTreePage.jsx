"use client";

import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  FamilyAccessPanel,
} from "@/features/family-management/client";
import { useFamilyTreeWorkspace } from "@/features/family-tree/hooks/useFamilyTreeWorkspace";
import { SpaceTreeWorkspace } from "@/features/family-tree/components/SpaceTreeWorkspace";

export function FamilyTreePage() {
  const {
    t, tree, real, state, notice, loadError, spacesDrawerOpen, setSpacesDrawerOpen,
    displaySpaces, preferredSpace, spacesLoading, sessionPending, sessionUserId, sessionUserName, reloadDbSpaces, retryLoadSpaces, onAction, switchSpace, openSpaces,
    handleExportGedcom, handleImportGedcom, exporting, importing,
  } = useFamilyTreeWorkspace();
  const canImport = Boolean(preferredSpace?.isDbSpace && ["OWNER", "ADMIN"].includes(preferredSpace.role));

  return (
    <main id="main-content" className="min-w-0 space-y-4">
      <h1 className="sr-only">{tree("title")}</h1>
      {notice && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-caption text-destructive">
          {notice}
        </p>
      )}
      {loadError && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-caption text-destructive">
          {t("spacesLoadError")}{" "}
          <Button type="button" variant="link" size="sm" onClick={retryLoadSpaces}>{t("retryLoadSpaces")}</Button>
        </p>
      )}

      {spacesLoading ? (
        <div className="rounded-2xl border border-dashed bg-surface p-10 text-center text-sm text-muted-foreground">
          {real("loading")}
        </div>
      ) : preferredSpace ? (
        <SpaceTreeWorkspace
          key={preferredSpace.id}
          space={preferredSpace}
          sessionUserId={sessionUserId}
          sessionUserName={sessionUserName}
          spaces={displaySpaces}
          onSwitchSpace={switchSpace}
          onOpenSpaces={openSpaces}
          onAction={onAction}
        />
      ) : (
        <div className="rounded-2xl border border-dashed bg-surface p-10 text-center">
          <h2 className="text-section font-semibold">{t("emptyTitle")}</h2>
          <p className="mt-2 text-muted-foreground">{t("emptyDescription")}</p>
          <Button type="button" className="mt-4" onClick={openSpaces}>
            {t("manageSpaces")}
          </Button>
        </div>
      )}

      {/* Family Spaces & Access Drawer */}
      <Sheet open={spacesDrawerOpen} onOpenChange={setSpacesDrawerOpen}>
        <SheetContent side="right" className="w-full max-w-md overflow-y-auto p-5">
          <SheetHeader className="p-0 pb-4">
            <SheetTitle>{t("manageSpaces")}</SheetTitle>
            <SheetDescription>{tree("metaDescription")}</SheetDescription>
          </SheetHeader>
          <FamilyAccessPanel
            state={state}
            space={preferredSpace}
            onAction={onAction}
            showSwitcher={false}
            sessionPending={sessionPending}
            sessionUserId={sessionUserId}
            sessionUserName={sessionUserName}
            onReloadSpaces={reloadDbSpaces}
          />

          {/* GEDCOM 5.5.1 (.ged) Import / Export Card */}
          <div className="mt-4 space-y-3 rounded-xl border border-border/80 bg-secondary-surface/40 p-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{tree("gedcomTitle")}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {tree(canImport ? "gedcomDbHint" : "gedcomMemberHint")}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!preferredSpace || exporting || importing}
                aria-busy={exporting}
                onClick={handleExportGedcom}
                className="h-9 w-full gap-1.5 rounded-xl bg-card text-xs font-semibold whitespace-nowrap"
              >
                <Download aria-hidden="true" className="size-3.5 text-primary" />
                {tree(exporting ? "gedcomExporting" : "gedcomExport")}
              </Button>
              {canImport && <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground whitespace-nowrap transition-colors hover:bg-secondary-surface">
                <Upload aria-hidden="true" className="size-3.5 text-primary" />
                {tree(importing ? "gedcomImporting" : "gedcomImport")}
                <input
                  type="file"
                  disabled={importing || exporting}
                  accept=".ged,.gedcom,text/plain"
                  className="sr-only"
                  onChange={handleImportGedcom}
                />
              </label>}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
