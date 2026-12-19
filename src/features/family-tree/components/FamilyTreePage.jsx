"use client";

import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Download, ListChecks, Search, Settings2, Upload, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FamilyAccessPanel,
  FamilyInvitationPanel,
  FamilyStorageRecovery,
} from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";
import { useFamilyTreeWorkspace, useFamilyTreeSpace } from "@/features/family-tree/hooks/useFamilyTreeWorkspace";
import { TreeCanvas } from "@/features/family-tree/components/TreeCanvas";
import { MemberList } from "@/features/family-tree/components/MemberList";
import { MemberDetails } from "@/features/family-tree/components/MemberDetails";
import { AddMemberDialog } from "@/features/family-tree/components/AddMemberDialog";
import { EditMemberDialog } from "@/features/family-tree/components/EditMemberDialog";
import { RelationshipPanel } from "@/features/family-tree/components/RelationshipPanel";
import { PersonReviewPanel } from "@/features/family-tree/components/PersonReviewPanel";

export function FamilyTreePage() {
  const {
    t, tree, state, storage, notice, loadError, spacesDrawerOpen, setSpacesDrawerOpen,
    displaySpaces, preferredSpace, sessionUserId, sessionUserName, reloadDbSpaces, retryLoadSpaces, onAction, switchSpace, openSpaces,
    handleExportGedcom, handleImportGedcom, exporting, importing,
  } = useFamilyTreeWorkspace();
  const canImport = !preferredSpace?.isDbSpace || ["OWNER", "ADMIN"].includes(preferredSpace.role);

  return (
    <main id="main-content" className="min-w-0 space-y-4">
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

      {storage === "corrupt" ? (
        <FamilyStorageRecovery onAction={onAction} />
      ) : preferredSpace ? (
        <SpaceTree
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
            sessionUserId={sessionUserId}
            sessionUserName={sessionUserName}
            onReloadSpaces={reloadDbSpaces}
          />

          {/* GEDCOM 5.5.1 (.ged) Import / Export Card */}
          <div className="mt-4 space-y-3 rounded-xl border border-border/80 bg-secondary-surface/40 p-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{tree("gedcomTitle")}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {tree(!preferredSpace?.isDbSpace ? "gedcomHint" : canImport ? "gedcomDbHint" : "gedcomMemberHint")}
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
                className="h-9 w-full gap-1.5 rounded-xl bg-white text-xs font-semibold whitespace-nowrap"
              >
                <Download aria-hidden="true" className="size-3.5 text-primary" />
                {tree(exporting ? "gedcomExporting" : "gedcomExport")}
              </Button>
              {canImport && <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-3 text-xs font-semibold text-foreground whitespace-nowrap transition-colors hover:bg-secondary-surface">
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

function SpaceTree({ space, sessionUserId, sessionUserName, spaces, onSwitchSpace, onOpenSpaces, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const format = useFormatter();

  const {
    members, selfId, roleKeyMap, selected, visibleMembers, hiddenCounts, descendantCount, results,
    pendingRelationships, pendingPeople, pendingTotal,
    editingMember, setEditingMember, quickAddState, setQuickAddState,
    view, setView, focusId, branch, collapsedIds, query, setQuery,
    highlightedPathIds, setHighlightedPathIds, mobileDetailsOpen, setMobileDetailsOpen,
    manageTab, setManageTab, selectPerson, selectBranch, toggleDescendants,
    openRelationships, openQuickAdd, openMobileQuickAdd, editMobileMember,
    highlightMobilePath, handleAddedPerson, refreshDbSpace, saveMember,
  } = useFamilyTreeSpace(space, onAction);
  const canManageTree = !space.isDbSpace || ["OWNER", "ADMIN"].includes(space.role);
  const canManageInvitations = space.isDbSpace ? canManageTree : space.ownerId === DEMO_ACCOUNT_ID;
  const activeManageTab = manageTab === "invitations" && !canManageInvitations ? "relationships" : manageTab;
  const canEditSelected = canManageTree || Boolean(selected && selected.id === selfId);
  const showProfileLink = Boolean(selected && (selected.id === selfId || selected.linked));

  const canvasTopOverlay = (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-white/92 p-1.5 shadow-sm backdrop-blur-md">
      <div className="relative min-w-[12rem] flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="tree-quick-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("findPersonPlaceholder")}
          aria-label={t("findPerson")}
          className="h-8 border-0 bg-transparent pl-8 pr-2 text-xs shadow-none focus-visible:ring-0"
        />
        {query.trim() && (
          <div
            className="absolute left-0 right-0 top-10 z-30 max-h-60 overflow-y-auto rounded-xl border border-border bg-white p-1.5 shadow-lg"
            role="group"
            aria-label={t("searchResults")}
          >
            {results.length ? (
              results.map((person) => {
                const portrait = getMemberPortrait(person.id, person.customPhoto);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => selectPerson(person.id, true, true)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                      {portrait ? (
                        <Image src={portrait} alt={person.name} fill sizes="28px" className="object-cover" unoptimized={portrait.startsWith("data:") || portrait.startsWith("/api/")} />
                      ) : (
                        <span className="flex size-full items-center justify-center">{person.initials}</span>
                      )}
                    </span>
                    <span lang={person.lang} className="truncate font-semibold text-foreground">
                      {person.name}
                    </span>
                    <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                      {tree(`roles.${person.roleKey}`)}
                    </span>
                  </button>
                );
              })
            ) : (
              <p role="status" className="p-2.5 text-xs text-muted-foreground">
                {t("noSearchResults")}
              </p>
            )}
          </div>
        )}
      </div>

      <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:inline-block" />

      <div
        role="group"
        aria-label={t("branchLabel")}
        className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-secondary-surface/80 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {["all", "ancestors", "descendants"].map((value) => {
          const active = branch === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => selectBranch(value)}
              className={`min-h-7 shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold leading-tight transition-colors ${
                active
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(`branches.${value}`)}
            </button>
          );
        })}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={t("centerOnMe")}
        title={t("centerOnMe")}
        disabled={!selfId}
        onClick={() => selectPerson(selfId, false, true)}
        className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-primary hover:bg-primary-soft/60"
      >
        <UsersRound aria-hidden="true" className="size-3.5" />
        <span className="hidden sm:inline">{t("centerOnMe")}</span>
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {space.imported && <p className="rounded-xl bg-secondary-surface p-3 text-caption">{t("importedNotice")}</p>}
      {space.hasMorePeople && (
        <p role="status" className="rounded-xl bg-secondary-surface p-3 text-caption">
          {tree("treePreviewLimit", { shown: format.number(members.length), total: format.number(space.totalPeople) })}
        </p>
      )}

      <Tabs value={view} onValueChange={setView} className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <TabsList aria-label={t("viewMode")} className="h-auto rounded-xl bg-secondary-surface/80 p-1">
              <TabsTrigger value="tree" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                {t("treeView")}
              </TabsTrigger>
              <TabsTrigger value="list" className="rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                {t("listView")}
              </TabsTrigger>
              <TabsTrigger id="family-manage-tab" value="manage" className="gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold">
                <ListChecks aria-hidden="true" className="size-3.5" />
                {t("manageTree")}
                {pendingTotal > 0 && (
                  <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary">
                    {format.number(pendingTotal)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <Select value={space.id} onValueChange={onSwitchSpace}>
              <SelectTrigger
                id="current-family-space"
                aria-label={t("switchSpace")}
                className="h-8 min-w-[9.5rem] gap-1.5 rounded-full border-border/80 bg-surface px-3 text-xs font-semibold text-foreground shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {spaces.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    <span lang={item.lang}>{item.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={t("manageSpaces")}
              title={t("manageSpaces")}
              onClick={onOpenSpaces}
              className="h-9 gap-1.5 rounded-xl text-xs"
            >
              <Settings2 aria-hidden="true" className="size-3.5" />
              <span className="hidden sm:inline">{t("manageSpaces")}</span>
            </Button>
            <AddMemberDialog
              space={space}
              onAction={onAction}
              targetPerson={selected}
              onAdded={handleAddedPerson}
            />
          </div>
        </div>

        <TabsContent value="tree" className="mt-3">
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0 space-y-3">
              {canvasTopOverlay}
              <TreeCanvas
                members={visibleMembers}
                roleKeyMap={roleKeyMap}
                selectedId={selected?.id}
                focusId={focusId}
                selfId={selfId}
                hiddenCounts={hiddenCounts}
                highlightedPathIds={highlightedPathIds}
                onSelect={selectPerson}
              />

              {/* Mobile Compact Selected Member Dock */}
              {selected && (() => {
                const selectedPortrait = getMemberPortrait(selected.id, selected.customPhoto);
                const selectedRoleKey = getSmartRoleKey(selected, members, selfId);
                const selectedRoleLabel = tree.has(`roles.${selectedRoleKey}`)
                  ? tree(`roles.${selectedRoleKey}`)
                  : tree("roles.relative");
                return (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-3.5 py-2.5 shadow-xs lg:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-primary-soft ring-2 ring-primary/25">
                        {selectedPortrait ? (
                          <Image src={selectedPortrait} alt={selected.name} fill sizes="40px" className="object-cover" unoptimized={selectedPortrait.startsWith("data:") || selectedPortrait.startsWith("/api/")} />
                        ) : (
                          <span className="flex size-full items-center justify-center text-xs font-bold text-primary">
                            {selected.initials}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p lang={selected.lang || "en"} className="truncate text-sm font-bold text-foreground">
                          {selected.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{selectedRoleLabel}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setMobileDetailsOpen(true)}
                      className="h-9 shrink-0 rounded-xl px-3 text-xs font-semibold"
                    >
                      {tree("mobileDetailsButton")}
                    </Button>
                  </div>
                );
              })()}
            </div>
            <aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}>
              <div className="sticky top-4">
                <MemberDetails
                  members={members}
                  memberId={selected?.id}
                  selfId={selfId}
                  canEdit={canEditSelected}
                  showProfileLink={showProfileLink}
                  onEdit={setEditingMember}
                  onManageRelationships={openRelationships}
                  onSelectMember={(id) => selectPerson(id, true, true)}
                  onQuickAdd={canManageTree ? openQuickAdd : undefined}
                  highlightedPathIds={highlightedPathIds}
                  onHighlightPath={setHighlightedPathIds}
                  descendantCount={branch === "ancestors" ? 0 : descendantCount}
                  descendantsCollapsed={collapsedIds.has(selected?.id)}
                  onToggleDescendants={toggleDescendants}
                />
              </div>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="list" className="mt-3">
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
            <MemberList members={members} roleKeyMap={roleKeyMap} selectedId={selected?.id} selfId={selfId} onSelect={selectPerson} />
            <aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}>
              <MemberDetails
                members={members}
                memberId={selected?.id}
                selfId={selfId}
                canEdit={canEditSelected}
                showProfileLink={showProfileLink}
                onEdit={setEditingMember}
                onManageRelationships={openRelationships}
                onSelectMember={(id) => selectPerson(id, true, true)}
                onQuickAdd={canManageTree ? openQuickAdd : undefined}
                descendantCount={descendantCount}
                descendantsCollapsed={collapsedIds.has(selected?.id)}
                onToggleDescendants={toggleDescendants}
              />
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="manage" className="mt-3">
          <section id="family-management" className="space-y-3 rounded-2xl border bg-surface p-5">
            <div>
              <h2 className="text-section font-semibold">{t("manageTree")}</h2>
              <p className="text-caption text-muted-foreground">{t("manageTreeHint")}</p>
            </div>
            <Tabs value={activeManageTab} onValueChange={setManageTab} className="min-w-0">
              <TabsList aria-label={t("manageTree")} className="h-auto max-w-full flex-wrap">
                <TabsTrigger value="relationships">
                  {t("relationshipsTitle")}
                  {pendingRelationships > 0 && (
                    <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">
                      {format.number(pendingRelationships)}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="people">
                  {t("personReviews")}
                  {pendingPeople > 0 && (
                    <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">
                      {format.number(pendingPeople)}
                    </span>
                  )}
                </TabsTrigger>
                {canManageInvitations && <TabsTrigger value="invitations">{t("invites")}</TabsTrigger>}
              </TabsList>
              <TabsContent value="relationships">
                <RelationshipPanel key={selected?.id || "none"} focusPersonId={selected?.id} space={space} onAction={onAction} onRefresh={refreshDbSpace} />
              </TabsContent>
              <TabsContent value="people">
                <PersonReviewPanel space={space} onAction={onAction} onRefresh={refreshDbSpace} sessionUserId={sessionUserId} sessionUserName={sessionUserName} />
              </TabsContent>
              {canManageInvitations && (
                <TabsContent value="invitations">
                  <FamilyInvitationPanel space={space} onAction={onAction} onRefresh={refreshDbSpace} sessionUserId={sessionUserId} />
                </TabsContent>
              )}
            </Tabs>
          </section>
        </TabsContent>
      </Tabs>

      {/* Mobile Details Sheet */}
      <Sheet open={mobileDetailsOpen} onOpenChange={setMobileDetailsOpen}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-4 lg:hidden">
          <SheetHeader className="p-0 pb-2">
            <SheetTitle>{t("personDetails")}</SheetTitle>
            <SheetDescription className="sr-only">{t("personDetailsDescription")}</SheetDescription>
          </SheetHeader>
          <MemberDetails
            members={members}
            memberId={selected?.id}
            selfId={selfId}
            hideHeading
            canEdit={canEditSelected}
            showProfileLink={showProfileLink}
            onEdit={editMobileMember}
            onManageRelationships={openRelationships}
            onSelectMember={(id) => selectPerson(id, true, true)}
            onQuickAdd={canManageTree ? openMobileQuickAdd : undefined}
            highlightedPathIds={highlightedPathIds}
            onHighlightPath={highlightMobilePath}
            descendantCount={branch === "ancestors" ? 0 : descendantCount}
            descendantsCollapsed={collapsedIds.has(selected?.id)}
            onToggleDescendants={toggleDescendants}
          />
          <SheetClose asChild>
            <Button type="button" variant="outline" className="mt-2 w-full">
              {t("closeDetails")}
            </Button>
          </SheetClose>
        </SheetContent>
      </Sheet>

      <AddMemberDialog
        key={`${quickAddState.target?.id || "none"}-${quickAddState.relation}-${quickAddState.open ? "open" : "closed"}`}
        space={space}
        onAction={onAction}
        open={quickAddState.open}
        onOpenChange={(open) => setQuickAddState((prev) => ({ ...prev, open }))}
        targetPerson={quickAddState.target}
        defaultRelation={quickAddState.relation}
        showTrigger={false}
        onAdded={handleAddedPerson}
      />

      <EditMemberDialog
        key={editingMember?.id || "closed"}
        member={editingMember}
        onClose={() => setEditingMember(null)}
        onSave={saveMember}
      />
    </div>
  );
}
