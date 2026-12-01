"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ChevronDown, ListChecks, Search, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FamilyAccessPanel, FamilyInvitationPanel, FamilyStorageRecovery, activeSpaces, useFamilyWorkspace, updateActiveSpace, updateWorkspace } from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { projectMembers, editPerson } from "@/features/family-tree/domain/relationships";
import { visibleBranchIds, visibleTreeIds, hiddenDescendantCount } from "@/features/family-tree/domain/branches";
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
  const available = activeSpaces(state, DEMO_ACCOUNT_ID);
  const space = available.find((item) => item.id === state.activeSpaceId) || available[0];
  function onAction(action) {
    try { action(); setNotice(null); return true; }
    catch (error) { const message = t.has(`errors.${error.message}`) ? t(`errors.${error.message}`) : t("errors.generic"); setNotice(message); toast.error(message); return false; }
  }
  return <main id="main-content" className="min-w-0 space-y-6">
    <header className="space-y-2"><p className="text-caption font-semibold text-brand-accent-foreground">{tree("eyebrow")}</p><h1 className="text-page font-bold">{tree("title")}</h1><p className="max-w-3xl text-body text-muted-foreground">{t("intro")}</p></header>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning bg-warning-soft p-3 text-caption text-warning"><p className="max-w-3xl">{t("demoNotice")}</p><p role="status">{t(storage === "saved" ? "savedLocally" : storage === "corrupt" ? "storageCorrupt" : "storageUnavailable")}</p></div>
    {notice && <p role="alert" className="rounded-lg border border-destructive p-3 text-caption text-destructive">{notice}</p>}
    {storage === "corrupt" ? <FamilyStorageRecovery onAction={onAction} /> : <>
    <div className="grid gap-3 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-end">
      {space && <div className="space-y-2"><Label htmlFor="current-family-space">{t("switchSpace")}</Label><Select value={space.id} onValueChange={(id) => onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })))}><SelectTrigger id="current-family-space" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{available.map((item) => <SelectItem key={item.id} value={item.id}><span lang={item.lang}>{item.name}</span></SelectItem>)}</SelectContent></Select></div>}
      <details open={!space} className={`group rounded-xl border bg-card px-4 py-2 ${space ? "" : "lg:col-span-2"}`}><summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">{t("manageSpaces")}<ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" /></summary><div className="mt-3 border-t pt-3"><FamilyAccessPanel state={state} space={space} onAction={onAction} showSwitcher={false} /></div></details>
    </div>
    {space ? <SpaceTree key={space.id} space={space} onAction={onAction} /> : <div className="rounded-xl border border-dashed p-8 text-center"><h2 className="text-section font-semibold">{t("emptyTitle")}</h2><p className="mt-2 text-muted-foreground">{t("emptyDescription")}</p></div>}
    </>}
  </main>;
}

function SpaceTree({ space, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const format = useFormatter();
  const members = useMemo(() => projectMembers(space), [space]);
  const selfId = members.find((person) => person.accountId === DEMO_ACCOUNT_ID)?.id;
  const [selectedId, setSelectedId] = useState(selfId || members[0]?.id);
  const [editingMember, setEditingMember] = useState(null);
  const [view, setView] = useState("tree");
  const [focusId, setFocusId] = useState(null);
  const [branch, setBranch] = useState("all");
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [manageTab, setManageTab] = useState("relationships");
  const selected = members.find((person) => person.id === selectedId) || members[0];
  const visibleIds = useMemo(() => visibleTreeIds(space, selected?.id, branch, collapsedIds), [space, selected?.id, branch, collapsedIds]);
  const visibleMembers = useMemo(() => members.filter((person) => visibleIds.has(person.id)), [members, visibleIds]);
  const hiddenCounts = useMemo(() => new Map(visibleMembers.map((person) => [person.id, hiddenDescendantCount(space, person.id, collapsedIds)])), [visibleMembers, space, collapsedIds]);
  const descendantCount = selected ? visibleBranchIds(space, selected.id, "descendants").size - 1 : 0;
  const results = query.trim() ? members.filter((person) => `${person.name} ${person.uid}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).slice(0, 8) : [];
  const pendingRelationships = space.proposals.filter((item) => item.status === "pending").length;
  const pendingPeople = space.persons.filter((person) => person.draft).length + space.claims.filter((item) => item.status === "pending").length;

  function selectPerson(id, showDetails = true, center = false) {
    setCollapsedIds((current) => new Set([...current].filter((rootId) => !visibleBranchIds(space, rootId, "descendants").has(id) || rootId === id)));
    setSelectedId(id);
    setFocusId(center ? id : null);
    setBranch("all");
    setView((current) => current === "list" ? "list" : "tree");
    setQuery("");
    setMobileDetailsOpen(showDetails && window.matchMedia("(max-width: 1023px)").matches);
  }

  function toggleDescendants() {
    setCollapsedIds((current) => { const next = new Set(current); if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id); return next; });
    setMobileDetailsOpen(false);
  }

  function openRelationships() {
    setManageTab("relationships");
    setView("manage");
    setMobileDetailsOpen(false);
    requestAnimationFrame(() => document.getElementById("family-manage-tab")?.focus());
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-nav text-muted-foreground"><UsersRound aria-hidden="true" className="size-4" />{t("visiblePeople", { count: format.number(members.length) })}</p><AddMemberDialog space={space} onAction={onAction} /></div>
    {space.imported && <p className="rounded-lg bg-secondary-surface p-3 text-caption">{t("importedNotice")}</p>}
    <Tabs value={view} onValueChange={setView} className="min-w-0">
      <TabsList aria-label={t("viewMode")} className="h-auto max-w-full flex-wrap"><TabsTrigger value="tree">{t("treeView")}</TabsTrigger><TabsTrigger value="list">{t("listView")}</TabsTrigger><TabsTrigger id="family-manage-tab" value="manage"><ListChecks aria-hidden="true" className="size-4" />{t("manageTree")}{pendingRelationships + pendingPeople > 0 && <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">{format.number(pendingRelationships + pendingPeople)}</span>}</TabsTrigger></TabsList>
      <TabsContent value="tree" className="mt-4">
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <div className="rounded-xl border bg-card p-3">
          <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] xl:grid-cols-[minmax(0,1fr)_11rem_auto]">
            <div className="space-y-2"><Label htmlFor="tree-quick-search">{t("findPerson")}</Label><div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 size-5 text-muted-foreground" /><Input id="tree-quick-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("findPersonPlaceholder")} className="pl-10" /></div></div>
            <div className="space-y-2"><Label htmlFor="tree-branch">{t("branchLabel")}</Label><Select value={branch} onValueChange={setBranch}><SelectTrigger id="tree-branch" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["all", "ancestors", "descendants"].map((value) => <SelectItem key={value} value={value}>{t(`branches.${value}`)}</SelectItem>)}</SelectContent></Select></div>
            <Button variant="outline" disabled={!selfId} onClick={() => selectPerson(selfId, false, true)}><UsersRound aria-hidden="true" className="size-4" />{t("centerOnMe")}</Button>
          </div>
          {query.trim() && <div className="mt-3 max-h-52 overflow-y-auto rounded-lg border bg-surface p-1" role="group" aria-label={t("searchResults")}>{results.length ? results.map((person) => <button key={person.id} type="button" onClick={() => selectPerson(person.id, true, true)} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-nav hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"><span lang={person.lang}>{person.name}</span></button>) : <p role="status" className="p-3 text-caption text-muted-foreground">{t("noSearchResults")}</p>}</div>}
          <p role="status" className="mt-2 text-caption text-muted-foreground">{t("showingPeople", { visible: format.number(visibleMembers.length), total: format.number(members.length) })}</p>
        </div>
        <TreeCanvas members={visibleMembers} selectedId={selected?.id} focusId={focusId} hiddenCounts={hiddenCounts} onSelect={selectPerson} />
      </div>
      <aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}><div className="sticky top-4"><MemberDetails members={members} memberId={selected?.id} onEdit={setEditingMember} onManageRelationships={openRelationships} descendantCount={branch === "ancestors" ? 0 : descendantCount} descendantsCollapsed={collapsedIds.has(selected?.id)} onToggleDescendants={toggleDescendants} /></div></aside>
    </div>
      </TabsContent>
      <TabsContent value="list" className="mt-4"><div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]"><MemberList members={members} selectedId={selected?.id} onSelect={selectPerson} /><aside className="hidden min-w-0 lg:block" aria-label={t("personDetails")}><MemberDetails members={members} memberId={selected?.id} onEdit={setEditingMember} onManageRelationships={openRelationships} descendantCount={descendantCount} descendantsCollapsed={collapsedIds.has(selected?.id)} onToggleDescendants={toggleDescendants} /></aside></div></TabsContent>
      <TabsContent value="manage" className="mt-4"><section id="family-management" className="space-y-3"><div><h2 className="text-section font-semibold">{t("manageTree")}</h2><p className="text-caption text-muted-foreground">{t("manageTreeHint")}</p></div><Tabs value={manageTab} onValueChange={setManageTab} className="min-w-0"><TabsList aria-label={t("manageTree")} className="h-auto max-w-full flex-wrap"><TabsTrigger value="relationships">{t("relationshipsTitle")}{pendingRelationships > 0 && <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">{format.number(pendingRelationships)}</span>}</TabsTrigger><TabsTrigger value="people">{t("personReviews")}{pendingPeople > 0 && <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">{format.number(pendingPeople)}</span>}</TabsTrigger>{space.ownerId === DEMO_ACCOUNT_ID && <TabsTrigger value="invitations">{t("invites")}</TabsTrigger>}</TabsList>
      <TabsContent value="relationships"><RelationshipPanel key={selected?.id || "none"} focusPersonId={selected?.id} space={space} onAction={onAction} /></TabsContent>
      <TabsContent value="people"><PersonReviewPanel space={space} onAction={onAction} /></TabsContent>
      {space.ownerId === DEMO_ACCOUNT_ID && <TabsContent value="invitations"><FamilyInvitationPanel space={space} onAction={onAction} /></TabsContent>}
    </Tabs></section></TabsContent>
    </Tabs>
    <Sheet open={mobileDetailsOpen} onOpenChange={setMobileDetailsOpen}><SheetContent side="bottom" showCloseButton={false} className="max-h-[85dvh] overflow-y-auto rounded-t-xl p-4 lg:hidden"><SheetHeader className="p-0"><SheetTitle>{t("personDetails")}</SheetTitle><SheetDescription className="sr-only">{t("personDetailsDescription")}</SheetDescription></SheetHeader><MemberDetails members={members} memberId={selected?.id} onEdit={(person) => { setMobileDetailsOpen(false); setEditingMember(person); }} onManageRelationships={openRelationships} descendantCount={branch === "ancestors" ? 0 : descendantCount} descendantsCollapsed={collapsedIds.has(selected?.id)} onToggleDescendants={toggleDescendants} /><SheetClose asChild><Button type="button" variant="outline">{t("closeDetails")}</Button></SheetClose></SheetContent></Sheet>
    <EditMemberDialog key={editingMember?.id || "closed"} member={editingMember} onClose={() => setEditingMember(null)} onSave={(id, name, revision) => onAction(() => updateActiveSpace(space.id, "personEdited", (current) => editPerson(current, id, name, revision)))} />
  </div>;
}
