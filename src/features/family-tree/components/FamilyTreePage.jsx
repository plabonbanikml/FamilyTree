"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { GitFork, Layers, ListChecks, Printer, Search, Settings2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FamilyAccessPanel,
  FamilyInvitationPanel,
  FamilyStorageRecovery,
  activeSpaces,
  useFamilyWorkspace,
  updateActiveSpace,
  updateWorkspace,
} from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { projectMembers, editPerson } from "@/features/family-tree/domain/relationships";
import { visibleBranchIds, visibleTreeIds, hiddenDescendantCount } from "@/features/family-tree/domain/branches";
import { getMemberPortrait } from "@/features/family-tree/utils/memberPortraits";
import { TreeCanvas } from "@/features/family-tree/components/TreeCanvas";
import { MemberList } from "@/features/family-tree/components/MemberList";
import { MemberDetails } from "@/features/family-tree/components/MemberDetails";
import { AddMemberDialog } from "@/features/family-tree/components/AddMemberDialog";
import { EditMemberDialog } from "@/features/family-tree/components/EditMemberDialog";
import { RelationshipPanel } from "@/features/family-tree/components/RelationshipPanel";
import { PersonReviewPanel } from "@/features/family-tree/components/PersonReviewPanel";

export function FamilyTreePage() {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const { state, storage } = useFamilyWorkspace();
  const [notice, setNotice] = useState(null);
  const [spacesDrawerOpen, setSpacesDrawerOpen] = useState(false);

  const available = activeSpaces(state, DEMO_ACCOUNT_ID);
  // Always surface populated sample trees alongside any active spaces so the
  // interactive tree canvas never loads as an empty or lonely single-node screen.
  const displaySpaces = useMemo(() => {
    const map = new Map();
    for (const item of state.spaces) map.set(item.id, item);
    for (const item of available) map.set(item.id, item);
    return [...map.values()];
  }, [available, state.spaces]);

  const preferredSpace = useMemo(() => {
    const active = displaySpaces.find((item) => item.id === state.activeSpaceId);
    if (active && active.persons.length > 1) return active;
    return displaySpaces.find((item) => item.persons.length > 1) || active || displaySpaces[0] || null;
  }, [displaySpaces, state.activeSpaceId]);

  function onAction(action) {
    try {
      action();
      setNotice(null);
      return true;
    } catch (error) {
      const message = t.has(`errors.${error.message}`) ? t(`errors.${error.message}`) : t("errors.generic");
      setNotice(message);
      toast.error(message);
      return false;
    }
  }

  return (
    <main id="main-content" className="min-w-0 space-y-4">
      {notice && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-caption text-destructive">
          {notice}
        </p>
      )}

      {storage === "corrupt" ? (
        <FamilyStorageRecovery onAction={onAction} />
      ) : preferredSpace ? (
        <SpaceTree
          key={preferredSpace.id}
          space={preferredSpace}
          spaces={displaySpaces}
          onSwitchSpace={(id) => onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })))}
          onOpenSpaces={() => setSpacesDrawerOpen(true)}
          onAction={onAction}
        />
      ) : (
        <div className="rounded-2xl border border-dashed bg-surface p-10 text-center">
          <h2 className="text-section font-semibold">{t("emptyTitle")}</h2>
          <p className="mt-2 text-muted-foreground">{t("emptyDescription")}</p>
          <Button type="button" className="mt-4" onClick={() => setSpacesDrawerOpen(true)}>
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
          <FamilyAccessPanel state={state} space={preferredSpace} onAction={onAction} showSwitcher={false} />
        </SheetContent>
      </Sheet>
    </main>
  );
}

function SpaceTree({ space, spaces, onSwitchSpace, onOpenSpaces, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const format = useFormatter();

  const members = useMemo(() => projectMembers(space), [space]);
  const selfId = members.find((person) => person.accountId === DEMO_ACCOUNT_ID)?.id;
  const [selectedId, setSelectedId] = useState(selfId || members[0]?.id);
  const [editingMember, setEditingMember] = useState(null);
  const [quickAddState, setQuickAddState] = useState({ open: false, target: null, relation: "none" });
  const [view, setView] = useState("tree");
  const [focusId, setFocusId] = useState(null);
  const [branch, setBranch] = useState("all");
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [manageTab, setManageTab] = useState("relationships");

  const selected = members.find((person) => person.id === selectedId) || members[0];
  const visibleIds = useMemo(
    () => visibleTreeIds(space, selected?.id, branch, collapsedIds),
    [space, selected?.id, branch, collapsedIds],
  );
  const visibleMembers = useMemo(
    () => members.filter((person) => visibleIds.has(person.id)),
    [members, visibleIds],
  );
  const hiddenCounts = useMemo(
    () => new Map(visibleMembers.map((person) => [person.id, hiddenDescendantCount(space, person.id, collapsedIds)])),
    [visibleMembers, space, collapsedIds],
  );
  const generationCount = useMemo(
    () => new Set(members.map((member) => member.generation)).size,
    [members],
  );
  const descendantCount = selected ? visibleBranchIds(space, selected.id, "descendants").size - 1 : 0;
  const results = query.trim()
    ? members
        .filter((person) => `${person.name} ${person.uid}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
        .slice(0, 8)
    : [];
  const pendingRelationships = space.proposals.filter((item) => item.status === "pending").length;
  const pendingPeople =
    space.persons.filter((person) => person.draft).length +
    space.claims.filter((item) => item.status === "pending").length;
  const pendingTotal = pendingRelationships + pendingPeople;

  function selectPerson(id, showDetails = true, center = false) {
    setCollapsedIds(
      (current) =>
        new Set([...current].filter((rootId) => !visibleBranchIds(space, rootId, "descendants").has(id) || rootId === id)),
    );
    setSelectedId(id);
    setFocusId(center ? id : null);
    setBranch("all");
    setView((current) => (current === "list" ? "list" : "tree"));
    setQuery("");
    setMobileDetailsOpen(showDetails && window.matchMedia("(max-width: 1023px)").matches);
  }

  function toggleDescendants() {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(selected.id)) next.delete(selected.id);
      else next.add(selected.id);
      return next;
    });
    setMobileDetailsOpen(false);
  }

  function openRelationships() {
    setManageTab("relationships");
    setView("manage");
    setMobileDetailsOpen(false);
    requestAnimationFrame(() => document.getElementById("family-manage-tab")?.focus());
  }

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
                const portrait = getMemberPortrait(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => selectPerson(person.id, true, true)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                      {portrait ? (
                        <Image src={portrait} alt={person.name} fill sizes="28px" className="object-cover" />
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
        className="flex items-center gap-0.5 rounded-lg bg-secondary-surface/80 p-0.5"
      >
        {["all", "ancestors", "descendants"].map((value) => {
          const active = branch === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setBranch(value);
                if (value !== "all" && selected) {
                  const count = visibleBranchIds(space, selected.id, value).size;
                  if (count <= 1) {
                    toast.info(
                      value === "descendants"
                        ? `${selected.name} has no descendants yet — select a parent or grandparent to see descendants.`
                        : `${selected.name} is at the top generation (no recorded ancestors).`,
                    );
                  }
                }
              }}
              className={`h-7 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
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
      {/* Compact Single-Row Action Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <GitFork aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-foreground">{tree("title")}</h1>
              <Select value={space.id} onValueChange={onSwitchSpace}>
                <SelectTrigger
                  id="current-family-space"
                  aria-label={t("switchSpace")}
                  className="h-7 w-auto gap-1.5 rounded-full border-border/80 bg-secondary-surface px-3 text-xs font-semibold text-foreground shadow-none"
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
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <UsersRound aria-hidden="true" className="size-3.5 text-primary/70" />
                {tree("statsMembers", { count: format.number(members.length) })}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Layers aria-hidden="true" className="size-3.5 text-amber-600/80" />
                {tree("statsGenerations", { count: format.number(generationCount) })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()} className="h-9 gap-1.5 rounded-xl text-xs">
            <Printer aria-hidden="true" className="size-3.5" />
            <span className="hidden sm:inline">{tree("printExport")}</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onOpenSpaces} className="h-9 gap-1.5 rounded-xl text-xs">
            <Settings2 aria-hidden="true" className="size-3.5" />
            <span className="hidden sm:inline">{t("manageSpaces")}</span>
          </Button>
          <AddMemberDialog
            space={space}
            onAction={onAction}
            targetPerson={selected}
            onAdded={(newId) => selectPerson(newId, true, true)}
          />
        </div>
      </header>

      {space.imported && <p className="rounded-xl bg-secondary-surface p-3 text-caption">{t("importedNotice")}</p>}

      <Tabs value={view} onValueChange={setView} className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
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

          {view === "tree" && (
            <p role="status" className="text-xs text-muted-foreground">
              {t("showingPeople", { visible: format.number(visibleMembers.length), total: format.number(members.length) })}
            </p>
          )}
        </div>

        <TabsContent value="tree" className="mt-3">
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
            <TreeCanvas
              members={visibleMembers}
              selectedId={selected?.id}
              focusId={focusId}
              selfId={selfId}
              hiddenCounts={hiddenCounts}
              onSelect={selectPerson}
              topOverlay={canvasTopOverlay}
            />
            <aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}>
              <div className="sticky top-4">
                <MemberDetails
                  members={members}
                  memberId={selected?.id}
                  selfId={selfId}
                  onEdit={setEditingMember}
                  onManageRelationships={openRelationships}
                  onSelectMember={(id) => selectPerson(id, true, true)}
                  onQuickAdd={(person, rel) => setQuickAddState({ open: true, target: person, relation: rel })}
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
            <MemberList members={members} selectedId={selected?.id} selfId={selfId} onSelect={selectPerson} />
            <aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}>
              <MemberDetails
                members={members}
                memberId={selected?.id}
                selfId={selfId}
                onEdit={setEditingMember}
                onManageRelationships={openRelationships}
                onSelectMember={(id) => selectPerson(id, true, true)}
                onQuickAdd={(person, rel) => setQuickAddState({ open: true, target: person, relation: rel })}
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
            <Tabs value={manageTab} onValueChange={setManageTab} className="min-w-0">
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
                {space.ownerId === DEMO_ACCOUNT_ID && <TabsTrigger value="invitations">{t("invites")}</TabsTrigger>}
              </TabsList>
              <TabsContent value="relationships">
                <RelationshipPanel key={selected?.id || "none"} focusPersonId={selected?.id} space={space} onAction={onAction} />
              </TabsContent>
              <TabsContent value="people">
                <PersonReviewPanel space={space} onAction={onAction} />
              </TabsContent>
              {space.ownerId === DEMO_ACCOUNT_ID && (
                <TabsContent value="invitations">
                  <FamilyInvitationPanel space={space} onAction={onAction} />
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
            hideHeading
            onEdit={(person) => {
              setMobileDetailsOpen(false);
              setEditingMember(person);
            }}
            onManageRelationships={openRelationships}
            onSelectMember={(id) => selectPerson(id, true, true)}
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
        onAdded={(newId) => selectPerson(newId, true, true)}
      />

      <EditMemberDialog
        key={editingMember?.id || "closed"}
        member={editingMember}
        onClose={() => setEditingMember(null)}
        onSave={(id, name, revision, details = {}) =>
          onAction(() =>
            updateActiveSpace(space.id, "personEdited", (current) => {
              const updated = editPerson(current, id, name, revision);
              return {
                ...updated,
                persons: updated.persons.map((p) =>
                  p.id === id
                    ? {
                        ...p,
                        birthYear: details.birthYear,
                        deathYear: details.deathYear,
                        biography: details.biography,
                      }
                    : p,
                ),
              };
            }),
          )
        }
      />
    </div>
  );
}
