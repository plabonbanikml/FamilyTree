"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Plus, RefreshCw, Search, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { familyMutation, familyRequest } from "../apiClient";
import { visibleTreeIds } from "../domain/branches";
import { projectMembers } from "../domain/relationships";
import { MemberDetails } from "./MemberDetails";
import { MemberList } from "./MemberList";
import { TreeCanvas } from "./TreeCanvas";
import { FamilyGuidancePanel } from "./FamilyGuidancePanel";
import { PersonDetailsFields } from "./PersonDetailsFields";

const RELATIONSHIP_TYPES = ["parent", "adoptiveParent", "stepParent", "partner", "guardian", "reportedSibling", "reportedRelative"];
const EMPTY_PERSON_DETAILS = { birthYear: "", deathYear: "", biography: "", visibility: "FAMILY" };

export function RealFamilyTreePage({ currentUserId }) {
  const t = useTranslations("RealFamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const treeText = useTranslations("FamilyTree");
  const format = useFormatter();
  const locale = useLocale();
  const [spaces, setSpaces] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [spaceId, setSpaceId] = useState("");
  const [loadedSpace, setSpace] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("tree");
  const [dialog, setDialog] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [selfName, setSelfName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [inviteTargetId, setInviteTargetId] = useState("");
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferConfirmation, setTransferConfirmation] = useState("");
  const [issuedCode, setIssuedCode] = useState("");
  const [adminMemberships, setAdminMemberships] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [adminClaims, setAdminClaims] = useState([]);
  const [personName, setPersonName] = useState("");
  const [editName, setEditName] = useState("");
  const [personDetails, setPersonDetails] = useState(EMPTY_PERSON_DETAILS);
  const [duplicateCandidates, setDuplicateCandidates] = useState(null);
  const [duplicateTargetId, setDuplicateTargetId] = useState("");
  const [mergeConfirmation, setMergeConfirmation] = useState("");
  const [reversibleMerges, setReversibleMerges] = useState([]);
  const [undoTarget, setUndoTarget] = useState(null);
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [relationType, setRelationType] = useState("parent");
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("all");
  const [personLimit, setPersonLimit] = useState(200);
  const [branchWindow, setBranchWindow] = useState(null);
  const [focusedWindowId, setFocusedWindowId] = useState(null);
  const [remoteSearchResults, setRemoteSearchResults] = useState([]);
  const [branchLoading, setBranchLoading] = useState(false);
  const [focusId, setFocusId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const loadedSpaceId = loadedSpace?.id;
  const loadedSpaceRole = loadedSpace?.role;

  const resetTreeWindow = useCallback(() => {
    setBranchWindow(null);
    setFocusedWindowId(null);
    setPersonLimit(200);
    setRemoteSearchResults([]);
    setQuery("");
  }, []);

  const loadSpaces = useCallback(async () => {
    const [result, statuses, invites] = await Promise.all([familyRequest("/api/family-spaces"), familyRequest("/api/family-memberships"), familyRequest("/api/family-invitations")]);
    setSpaces(result);
    setMemberships(statuses);
    setSuggestions(invites);
    if (loadedSpaceId && !result.some((item) => item.id === loadedSpaceId)) resetTreeWindow();
    setSpaceId((current) => result.some((item) => item.id === current) ? current : result[0]?.id || "");
  }, [loadedSpaceId, resetTreeWindow]);

  const loadTree = useCallback(async (id) => {
    const result = await familyRequest(`/api/family-spaces/${encodeURIComponent(id)}?limit=${personLimit}`);
    setSpace(result);
    setSelectedId((current) => result.persons.some((person) => person.id === current && !person.draft)
      ? current : current && focusedWindowId === current ? current : result.persons.find((person) => !person.draft)?.id || null);
  }, [personLimit, focusedWindowId]);

  const loadAdmin = useCallback(async (id) => {
    const [members, invites, claims, merges] = await Promise.all([
      familyRequest(`/api/family-spaces/${encodeURIComponent(id)}/memberships`),
      familyRequest(`/api/family-spaces/${encodeURIComponent(id)}/invitations`),
      familyRequest(`/api/family-spaces/${encodeURIComponent(id)}/claims`),
      familyRequest(`/api/family-spaces/${encodeURIComponent(id)}/people/merges`),
    ]);
    setAdminMemberships(members);
    setInvitations(invites);
    setAdminClaims(claims);
    setReversibleMerges(merges);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([familyRequest("/api/family-spaces"), familyRequest("/api/family-memberships"), familyRequest("/api/family-invitations")])
      .then(([result, statuses, invites]) => { if (active) {
        const params = new URLSearchParams(window.location.search);
        const requestedSpace = params.get("space");
        const requestedView = params.get("view");
        setSpaces(result); setMemberships(statuses); setSuggestions(invites);
        setSpaceId(result.some((item) => item.id === requestedSpace) ? requestedSpace : result[0]?.id || "");
        if (["tree", "list", "review", "access"].includes(requestedView)) setView(requestedView);
        if (["join", "add", "invite"].includes(params.get("action"))) setDialog(params.get("action"));
      } })
      .catch((failure) => { if (active) { setSpaces([]); setError(failure.message); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function refreshSuggestions() {
      if (document.visibilityState !== "visible") return;
      try {
        const invites = await familyRequest("/api/family-invitations");
        if (active) setSuggestions(invites);
      } catch { /* Keep the last visible result; the initial load reports API errors. */ }
    }
    const interval = window.setInterval(refreshSuggestions, 60_000);
    window.addEventListener("focus", refreshSuggestions);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", refreshSuggestions); };
  }, []);

  useEffect(() => {
    if (!spaceId) return undefined;
    let active = true;
    familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}?limit=${personLimit}`)
      .then((result) => { if (active) { setSpace(result); setSelectedId((current) => result.persons.some((person) => person.id === current && !person.draft) || current === focusedWindowId ? current : result.persons.find((person) => !person.draft)?.id || null); setView((current) => current === "access" && !["OWNER", "ADMIN"].includes(result.role) ? "tree" : current); setError(""); } })
      .catch((failure) => { if (active) { setSpace(null); setError(failure.message); } });
    return () => { active = false; };
  }, [spaceId, personLimit, focusedWindowId]);

  useEffect(() => {
    if (loadedSpaceId !== spaceId || !["OWNER", "ADMIN"].includes(loadedSpaceRole)) return undefined;
    let active = true;
    function refreshAdmin() {
      if (document.visibilityState !== "visible") return;
      Promise.all([
        familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/memberships`),
        familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/invitations`),
        familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/claims`),
        familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/people/merges`),
      ]).then(([members, invites, claims, merges]) => { if (active) { setAdminMemberships(members); setInvitations(invites); setAdminClaims(claims); setReversibleMerges(merges); } })
        .catch((failure) => { if (active) setError(failure.message); });
    }
    const initial = window.setTimeout(refreshAdmin, 0);
    window.addEventListener("focus", refreshAdmin);
    return () => { active = false; window.clearTimeout(initial); window.removeEventListener("focus", refreshAdmin); };
  }, [spaceId, loadedSpaceId, loadedSpaceRole]);

  useEffect(() => {
    if (!spaceId) return undefined;
    let active = true;
    async function refreshVisibleTree() {
      if (document.visibilityState !== "visible") return;
      try {
        const result = await familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}?limit=${personLimit}`);
        if (active) {
          setSpace(result);
          setSelectedId((current) => result.persons.some((person) => person.id === current && !person.draft)
            ? current : result.persons.find((person) => !person.draft)?.id || null);
        }
      } catch (failure) {
        if (active && ["unauthorized", "forbidden", "notFound"].includes(failure.message)) { setSpace(null); setError(failure.message); }
      }
    }
    const interval = window.setInterval(refreshVisibleTree, 30000);
    window.addEventListener("focus", refreshVisibleTree);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", refreshVisibleTree); };
  }, [spaceId, personLimit]);

  useEffect(() => {
    if (!spaceId || !selectedId || (branch === "all" && !focusedWindowId)) return undefined;
    let active = true;
    const focus = branch === "all" ? focusedWindowId : selectedId;
    const timer = window.setTimeout(() => setBranchLoading(true), 0);
    familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/branches?focusId=${encodeURIComponent(focus)}&direction=${branch}`)
      .then((result) => { if (active) { setBranchWindow(result); setBranchLoading(false); } })
      .catch((failure) => { if (active) { setBranchWindow(null); setBranchLoading(false); setError(failure.message); } });
    return () => { active = false; window.clearTimeout(timer); };
  }, [spaceId, selectedId, branch, focusedWindowId, loadedSpace?.graphRevision]);

  useEffect(() => {
    if (!spaceId || !loadedSpace?.hasMorePeople || query.trim().length < 2) return undefined;
    let active = true;
    const timer = window.setTimeout(() => {
      familyRequest(`/api/family-spaces/${encodeURIComponent(spaceId)}/people/search?q=${encodeURIComponent(query.trim())}`)
        .then((result) => { if (active) setRemoteSearchResults(result); })
        .catch(() => { if (active) setRemoteSearchResults([]); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [spaceId, loadedSpace?.hasMorePeople, query]);

  const space = loadedSpace?.id === spaceId ? loadedSpace : null;
  const members = useMemo(() => space ? projectMembers(space) : [], [space]);
  const activeBranchWindow = branchWindow && branchWindow.direction === branch && branchWindow.focusId === (branch === "all" ? focusedWindowId : selectedId) ? branchWindow : null;
  const treeSpace = useMemo(() => space && activeBranchWindow ? { ...space, persons: activeBranchWindow.persons, relationships: activeBranchWindow.relationships } : space, [space, activeBranchWindow]);
  const treeMembers = useMemo(() => treeSpace ? projectMembers(treeSpace) : [], [treeSpace]);
  const selected = treeMembers.find((person) => person.id === selectedId) || members.find((person) => person.id === selectedId) || null;
  const visibleIds = useMemo(() => treeSpace ? visibleTreeIds(treeSpace, selectedId, branch, new Set()) : new Set(), [treeSpace, selectedId, branch]);
  const visibleMembers = useMemo(() => treeMembers.filter((person) => visibleIds.has(person.id)), [treeMembers, visibleIds]);
  const searchResults = query.trim()
    ? space?.hasMorePeople && query.trim().length >= 2
      ? remoteSearchResults
      : members.filter((person) => `${person.name} ${person.uid}`.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale))).slice(0, 8)
    : [];
  const canReview = space && ["OWNER", "ADMIN"].includes(space.role);
  const canEditSelected = Boolean(canReview || selected?.accountId === currentUserId);
  const drafts = space?.persons.filter((person) => person.draft) || [];
  const proposals = space?.proposals.filter((proposal) => proposal.status === "pending") || [];
  const joinRequests = canReview ? adminMemberships.filter((item) => item.status === "PENDING") : [];
  const pendingClaims = canReview ? adminClaims.filter((item) => item.status === "PENDING") : [];
  const transferTargets = space?.role === "OWNER" ? adminMemberships.filter((item) => item.status === "ACTIVE" && item.userId !== currentUserId) : [];
  const myClaims = space?.myClaims || [];
  const selectedClaim = myClaims.find((item) => item.personId === selectedId);
  const canClaimSelected = Boolean(selected && selected.visibility === "FAMILY" && !selected.linked &&
    !space.myLinkedPersonId &&
    !myClaims.some((item) => item.status === "PENDING"));
  const pendingMemberships = memberships.filter((item) => ["PENDING", "APPROVED"].includes(item.status));
  const base = spaceId ? `/api/family-spaces/${encodeURIComponent(spaceId)}` : "";

  function errorMessage() {
    return t.has(`errors.${error}`) ? t(`errors.${error}`) : workspace.has(`errors.${error}`) ? workspace(`errors.${error}`) : t("errors.generic");
  }

  async function run(action, refreshSpace = true) {
    if (busy) return false;
    setBusy(true); setError(""); setNotice("");
    try {
      await action(); await loadSpaces();
      if (refreshSpace && spaceId) await loadTree(spaceId);
      return true;
    } catch (failure) {
      setError(failure.message);
      if (["unauthorized", "forbidden", "notFound"].includes(failure.message)) setSpace(null);
      return false;
    } finally { setBusy(false); }
  }

  function openDialog(kind) {
    setError(""); setNotice("");
    if (kind === "invite") setIssuedCode("");
    if (kind === "edit") {
      setEditName(selected?.name || "");
      setPersonDetails({ birthYear: selected?.birthYear ?? "", deathYear: selected?.deathYear ?? "", biography: selected?.biography || "", visibility: selected?.visibility || "FAMILY" });
    }
    if (kind === "add") setPersonDetails(EMPTY_PERSON_DETAILS);
    if (kind === "relationship") setFromId(selected?.id || "");
    if (kind === "transfer") { setTransferTargetId(""); setTransferConfirmation(""); }
    setDialog(kind);
  }

  async function openDuplicates() {
    if (!selected) return;
    setDuplicateCandidates(null); setDuplicateTargetId(""); setMergeConfirmation(""); setError(""); setDialog("duplicates");
    try { setDuplicateCandidates(await familyRequest(`${base}/people/${encodeURIComponent(selected.id)}/duplicates`)); }
    catch (failure) { setError(failure.message); setDuplicateCandidates([]); }
  }

  async function submitMerge(event) {
    event.preventDefault();
    const target = duplicateCandidates?.find((item) => item.id === duplicateTargetId);
    if (!selected || !target || mergeConfirmation !== selected.name) return;
    if (await run(() => familyMutation(`${base}/people/merge`, "POST", { sourceId: selected.id, targetId: target.id, sourceRevision: selected.revision, targetRevision: target.revision }))) {
      await loadAdmin(spaceId);
      setSelectedId(target.id); setFocusedWindowId(target.id); setDialog(""); setNotice(t("mergeComplete"));
    }
  }

  async function submitUndo(event) {
    event.preventDefault();
    if (!undoTarget) return;
    const restoredId = undoTarget.source?.id;
    if (await run(() => familyMutation(`${base}/people/merges/${encodeURIComponent(undoTarget.id)}/undo`, "POST"))) {
      await loadAdmin(spaceId);
      setUndoTarget(null); setDialog(""); setNotice(t("mergeUndone"));
      if (restoredId) { setSelectedId(restoredId); setFocusedWindowId(restoredId); setView("tree"); }
    }
  }

  function selectPerson(id, center = false) {
    setSelectedId(id); setQuery("");
    if (center) { setFocusId(id); if (!space?.persons.some((person) => person.id === id)) setFocusedWindowId(id); }
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileDetailsOpen(true);
  }

  async function refreshNow() {
    if (!spaceId || refreshing) return;
    setRefreshing(true); setError("");
    try { await loadTree(spaceId); }
    catch (failure) { setError(failure.message); }
    finally { setRefreshing(false); }
  }

  async function submitCreate(event) {
    event.preventDefault();
    const created = await run(async () => {
      const result = await familyMutation("/api/family-spaces", "POST", { name: familyName, selfName, lang: locale });
      resetTreeWindow(); setSpaceId(result.id);
    }, false);
    if (created) { setFamilyName(""); setSelfName(""); setDialog(""); setNotice(t("spaceCreated")); setView("tree"); }
  }

  async function submitJoin(event) {
    event.preventDefault();
    const normalizedCode = joinCode.replace(/[\u09e6-\u09ef]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6)).replace(/[\s-]/g, "");
    if (!/^\d{16}$/.test(normalizedCode)) { setError("invalidCode"); return; }
    const joined = await run(() => familyMutation("/api/family-invitations/accept", "POST", { code: joinCode }), false);
    if (joined) { setJoinCode(""); setDialog(""); setNotice(t("joinPending")); }
  }

  async function submitAdd(event) {
    event.preventDefault();
    if (await run(() => familyMutation(`${base}/people`, "POST", { name: personName, lang: /[\u0980-\u09ff]/.test(personName) ? "bn" : locale, ...personDetails }))) {
      setPersonName(""); setDialog(""); setNotice(t("draftCreated")); setView("review");
    }
  }

  async function submitEdit(event) {
    event.preventDefault();
    if (!selected) return;
    if (await run(() => familyMutation(`${base}/people/${encodeURIComponent(selected.id)}`, "PATCH", { name: editName, revision: selected.revision, ...personDetails }))) {
      setEditName(""); setDialog(""); setNotice(t("memberSaved"));
    }
  }

  async function submitRelationship(event) {
    event.preventDefault();
    if (await run(() => familyMutation(`${base}/relationship-proposals`, "POST", { from: fromId, to: toId, type: relationType }))) {
      setFromId(""); setToId(""); setDialog(""); setNotice(t("relationshipProposed")); setView("review");
    }
  }

  async function submitInvitation(event) {
    event.preventDefault();
    if (!/^[0-9a-f-]{36}$/i.test(inviteTargetId.trim())) { setError("invalidInput"); return; }
    setBusy(true); setError("");
    try {
      const result = await familyMutation(`${base}/invitations`, "POST", { targetUserId: inviteTargetId.trim() });
      setIssuedCode(result.code);
      setInviteTargetId("");
      await loadAdmin(spaceId);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function reviewJoinRequest(userId, decision) {
    if (await run(() => familyMutation(`${base}/memberships/${encodeURIComponent(userId)}`, "PATCH", { decision }))) {
      await loadAdmin(spaceId);
      setNotice(t(decision === "APPROVED" ? "requestApproved" : "requestDeclined"));
    }
  }

  async function requestClaim(personId) {
    if (await run(() => familyMutation(`${base}/people/${encodeURIComponent(personId)}/claims`, "POST"))) {
      setNotice(t("claimRequested"));
    }
  }

  async function reviewClaim(claimId, decision) {
    if (await run(() => familyMutation(`${base}/claims/${encodeURIComponent(claimId)}`, "PATCH", { decision }))) {
      await loadAdmin(spaceId);
      setNotice(t(decision === "confirmed" ? "claimApproved" : "claimDeclined"));
    }
  }

  async function submitTransfer(event) {
    event.preventDefault();
    if (!space || transferConfirmation !== space.name || !transferTargetId) { setError("invalidInput"); return; }
    if (await run(() => familyMutation(`${base}/ownership`, "POST", { targetUserId: transferTargetId }))) {
      setDialog(""); setTransferConfirmation(""); setTransferTargetId(""); setNotice(t("ownershipTransferred"));
      await loadAdmin(spaceId);
    }
  }

  const guidance = [];
  if (pendingMemberships.some((item) => item.status === "APPROVED")) guidance.push({ key: "approved", title: t("guidance.approvedTitle"),
    description: t("guidance.approvedDescription"), action: t("guidance.showRequest"),
    onAction: () => document.getElementById("family-pending-memberships")?.scrollIntoView({ block: "center" }) });
  if (joinRequests.length) guidance.push({ key: "join", title: t("guidance.joinTitle", { count: format.number(joinRequests.length) }),
    description: t("guidance.joinDescription"), action: t("guidance.reviewAccess"), onAction: () => setView("access") });
  if (pendingClaims.length) guidance.push({ key: "claims", title: t("guidance.claimTitle", { count: format.number(pendingClaims.length) }),
    description: t("guidance.claimDescription"), action: t("guidance.showClaims"),
    onAction: () => document.getElementById("family-pending-claims")?.scrollIntoView({ block: "center" }) });
  if (drafts.length || proposals.length) guidance.push({ key: "review", title: t("guidance.reviewTitle", { count: format.number(drafts.length + proposals.length) }),
    description: t("guidance.reviewDescription"), action: t("guidance.openReview"), onAction: () => setView("review") });
  if (suggestions.length) guidance.push({ key: "invitation", title: t("guidance.invitationTitle"),
    description: t("guidance.invitationDescription"), action: t("guidance.joinWithCode"),
    space: suggestions[0].space, onAction: () => openDialog("join") });
  if (guidance.length < 2 && members.length > 1 && selected) guidance.push({ key: "relationship", title: t("guidance.relationshipTitle"),
    description: t("guidance.relationshipDescription"), action: t("guidance.proposeRelationship"), person: selected,
    onAction: () => openDialog("relationship") });
  if (guidance.length < 2) guidance.push({ key: "person", title: t("guidance.personTitle"),
    description: t("guidance.personDescription"), action: t("guidance.addPerson"), onAction: () => openDialog("add") });

  return <main id="main-content" className="min-w-0 space-y-6">
    <header className="space-y-2"><p className="text-caption font-semibold text-brand-accent-foreground">{treeText("eyebrow")}</p><h1 className="text-page font-bold">{treeText("title")}</h1><p className="text-body text-muted-foreground">{t("intro")}</p></header>
    {error && !dialog && <p role="alert" className="rounded-lg border border-destructive bg-card p-3 text-caption text-destructive">{errorMessage()}</p>}
    {notice && <p role="status" className="rounded-lg border border-success bg-success-soft p-3 text-caption text-success">{notice}</p>}
    {suggestions.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-primary-soft p-4"><p className="text-nav text-primary">{t("suggestionIntro")} <span lang={suggestions[0].space.lang} className="font-semibold">{suggestions[0].space.name}</span>{suggestions.length > 1 ? ` ${t("suggestionMore", { count: format.number(suggestions.length - 1) })}` : ""}. {t("suggestionPrompt")}</p><Button size="sm" onClick={() => openDialog("join")}>{t("joinSpace")}</Button></div>}
    {spaces === null ? <p role="status" className="text-muted-foreground">{t("loading")}</p> : <>
      {spaces.length ? <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border bg-card p-4"><div className="w-full max-w-sm space-y-2"><Label htmlFor="real-space">{workspace("switchSpace")}</Label><Select value={spaceId} onValueChange={(id) => { resetTreeWindow(); setSpaceId(id); setView("tree"); setBranch("all"); setFocusId(null); }}><SelectTrigger id="real-space" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{spaces.map((item) => <SelectItem key={item.id} value={item.id}><span lang={item.lang}>{item.name}</span></SelectItem>)}</SelectContent></Select></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => openDialog("join")}>{t("joinSpace")}</Button><Button variant="outline" onClick={() => openDialog("create")}>{t("newSpace")}</Button></div></div>
        : <Card><CardContent className="space-y-4 p-6 text-center sm:p-10"><UsersRound aria-hidden="true" className="mx-auto size-10 text-primary" /><h2 className="text-section font-semibold">{t("emptyTitle")}</h2><p className="mx-auto max-w-lg text-body text-muted-foreground">{t("emptyDescription")}</p><div className="flex flex-wrap justify-center gap-3"><Button onClick={() => openDialog("create")}>{t("newSpace")}</Button><Button variant="outline" onClick={() => openDialog("join")}>{t("joinSpace")}</Button></div></CardContent></Card>}
      {pendingMemberships.length > 0 && <section id="family-pending-memberships" className="rounded-xl border bg-card p-4" aria-label={t("pendingRequests")}><h2 className="text-card-heading font-semibold">{t("pendingRequests")}</h2><div className="mt-3 space-y-2">{pendingMemberships.map((item) => <div key={item.spaceId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p lang={item.space.lang} className="text-nav font-medium">{item.space.name}</p><p className="text-caption text-muted-foreground">{t(item.status === "APPROVED" ? "approvedRequest" : "pendingRequest")}</p></div>{item.status === "APPROVED" && <Button size="sm" disabled={busy} onClick={async () => { if (await run(() => familyMutation(`/api/family-spaces/${encodeURIComponent(item.spaceId)}/membership/activate`, "POST"), false)) setNotice(t("membershipActivated")); }}>{t("activateMembership")}</Button>}</div>)}</div></section>}
      {space && <>
        {space.role === "OWNER" && <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={() => openDialog("transfer")}>{t("transferOwnership")}</Button></div>}
        {selected && canReview && !selected.linked && <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={openDuplicates}>{t("checkDuplicates")}</Button></div>}
        {selected && (canClaimSelected || selectedClaim) && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4" aria-label={t("claimTitle")}>
          <div><h3 className="text-nav font-semibold">{t("claimTitle")}</h3><p className="text-caption text-muted-foreground"><span lang={selected.lang}>{selected.name}</span> · {selectedClaim ? t(`claimStatus.${selectedClaim.status}`) : t("claimHint")}</p></div>
          {canClaimSelected && <Button type="button" variant="outline" disabled={busy} onClick={() => requestClaim(selected.id)}>{t("requestClaim")}</Button>}
        </section>}
        {pendingClaims.length > 0 && <section id="family-pending-claims" className="rounded-xl border bg-card p-4" aria-label={t("claimsTitle")}>
          <h3 className="text-card-heading font-semibold">{t("claimsTitle")}</h3><p className="mt-1 text-caption text-muted-foreground">{t("claimsHint")}</p>
          <div className="mt-3 space-y-2">{pendingClaims.map((claim) => {
            const person = space.persons.find((item) => item.id === claim.personId);
            return <div key={claim.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><p className="text-nav"><span lang={/[\u0980-\u09ff]/.test(claim.user.displayName) ? "bn" : locale}>{claim.user.displayName}</span> → <span lang={claim.person?.lang || person?.lang || locale}>{claim.person?.name || person?.name || t("unknownPerson")}</span></p><div className="flex gap-2"><Button size="sm" disabled={busy || claim.userId === currentUserId} onClick={() => reviewClaim(claim.id, "confirmed")}>{t("approve")}</Button><Button size="sm" variant="outline" disabled={busy || claim.userId === currentUserId} onClick={() => reviewClaim(claim.id, "declined")}>{workspace("decline")}</Button></div></div>;
          })}</div>
        </section>}
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 lang={space.lang} className="text-section font-semibold">{space.name}</h2><p className="text-caption text-muted-foreground">{workspace("visiblePeople", { count: format.number(members.length) })}</p></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={refreshNow} disabled={refreshing}><RefreshCw aria-hidden="true" className={`size-4 ${refreshing ? "animate-spin" : ""}`} />{t("refreshTree")}</Button><Button type="button" size="sm" onClick={() => openDialog("add")}><Plus aria-hidden="true" className="size-4" />{t("addPerson")}</Button></div></div>
        {["tree", "list"].includes(view) && <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3" role="status"><span className="text-caption text-muted-foreground">{t("loadedPeople", { loaded: format.number(members.length), total: format.number(space.totalPeople) })}</span>{space.hasMorePeople && personLimit < 2000 && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setPersonLimit((current) => Math.min(current + 200, 2000))}>{t("loadMorePeople")}</Button>}{space.hasMorePeople && personLimit >= 2000 && <span className="text-caption text-muted-foreground">{t("searchRemaining")}</span>}{focusedWindowId && <Button type="button" size="sm" variant="outline" onClick={() => { setFocusedWindowId(null); setBranch("all"); }}>{t("showOverview")}</Button>}{branchLoading && <span className="text-caption text-muted-foreground">{t("loadingBranch")}</span>}{activeBranchWindow?.truncated && <span className="text-caption text-muted-foreground">{t("branchTruncated")}</span>}</div>}
        {view === "review" && canReview && <Card><CardContent className="space-y-3"><h2 className="text-card-heading font-semibold">{t("recentMerges")}</h2><p className="text-caption text-muted-foreground">{t("undoMergeHint")}</p>{reversibleMerges.length ? reversibleMerges.map((merge) => <div key={merge.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><p className="text-nav"><span lang={merge.source?.lang || locale}>{merge.source?.name || t("unknownPerson")}</span> → <span lang={merge.target?.lang || locale}>{merge.target?.name || t("unknownPerson")}</span></p><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setUndoTarget(merge); setDialog("undo"); }}>{t("undoMerge")}</Button></div>) : <p className="text-caption text-muted-foreground">{t("noReversibleMerges")}</p>}</CardContent></Card>}
        {["tree", "list"].includes(view) && <div className="lg:hidden"><FamilyGuidancePanel steps={guidance.slice(0, 2)} /></div>}
        <Tabs value={view} onValueChange={setView}><TabsList aria-label={workspace("viewMode")} className="h-auto max-w-full flex-wrap"><TabsTrigger value="tree">{workspace("treeView")}</TabsTrigger><TabsTrigger value="list">{workspace("listView")}</TabsTrigger><TabsTrigger value="review">{t("reviewTab")}{drafts.length + proposals.length > 0 && <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">{format.number(drafts.length + proposals.length)}</span>}</TabsTrigger>{canReview && <TabsTrigger value="access">{t("accessTab")}{joinRequests.length > 0 && <span className="rounded-full bg-primary-soft px-2 text-caption text-primary">{format.number(joinRequests.length)}</span>}</TabsTrigger>}</TabsList>
          <TabsContent value="tree" className="mt-4"><div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]"><div className="min-w-0 space-y-4"><div className="rounded-xl border bg-card p-3 sm:p-4"><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]"><div><Label htmlFor="real-tree-search">{t("findPerson")}</Label><div className="relative mt-2"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 size-5 text-muted-foreground" /><Input id="real-tree-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("findPersonPlaceholder")} className="pl-10" /></div></div><div><Label htmlFor="real-tree-branch">{workspace("branchLabel")}</Label><Select value={branch} onValueChange={setBranch}><SelectTrigger id="real-tree-branch" className="mt-2 w-full"><SelectValue /></SelectTrigger><SelectContent>{["all", "ancestors", "descendants"].map((value) => <SelectItem key={value} value={value}>{workspace(`branches.${value}`)}</SelectItem>)}</SelectContent></Select></div></div>{query.trim() && <div role="group" aria-label={t("searchResults")} className="mt-2 max-h-52 overflow-y-auto rounded-lg border bg-surface p-1">{searchResults.length ? searchResults.map((person) => <button key={person.id} type="button" onClick={() => { selectPerson(person.id, true); setBranch("all"); }} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-nav hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"><span lang={person.lang}>{person.name}</span></button>) : <p role="status" className="p-3 text-caption text-muted-foreground">{t("noSearchResults")}</p>}</div>}<p role="status" className="mt-2 text-caption text-muted-foreground">{t("showingPeople", { visible: format.number(visibleMembers.length), total: format.number(space.totalPeople) })}</p></div><TreeCanvas members={visibleMembers} selectedId={selectedId} focusId={focusId} hiddenCounts={new Map()} onSelect={selectPerson} /></div><aside aria-label={treeText("detailsTitle")} className="hidden min-w-0 space-y-4 lg:block lg:self-start"><FamilyGuidancePanel steps={guidance.slice(0, 3)} /><MemberDetails members={view === "tree" ? treeMembers : members} memberId={selectedId} showProfileLink canEdit={canEditSelected} onEdit={() => openDialog("edit")} onManageRelationships={() => openDialog("relationship")} /></aside></div></TabsContent>
          <TabsContent value="list" className="mt-4"><div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]"><MemberList members={members} selectedId={selectedId} onSelect={selectPerson} /><aside className="hidden min-w-0 space-y-4 lg:block"><FamilyGuidancePanel steps={guidance.slice(0, 3)} /><MemberDetails members={view === "tree" ? treeMembers : members} memberId={selectedId} showProfileLink canEdit={canEditSelected} onEdit={() => openDialog("edit")} onManageRelationships={() => openDialog("relationship")} /></aside></div></TabsContent>
          <TabsContent value="review" className="mt-4"><div className="grid gap-4 lg:grid-cols-2"><Card><CardContent className="space-y-3"><h2 className="text-card-heading font-semibold">{t("draftsTitle")}</h2>{drafts.length ? drafts.map((person) => <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><span lang={person.lang}>{person.name}</span>{canReview ? <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => familyMutation(`${base}/people/${encodeURIComponent(person.id)}/publish`, "POST"))}>{t("publish")}</Button> : <span className="text-caption text-muted-foreground">{t("awaitingReview")}</span>}</div>) : <p className="text-caption text-muted-foreground">{t("noDrafts")}</p>}</CardContent></Card><Card><CardContent className="space-y-3"><h2 className="text-card-heading font-semibold">{t("proposalsTitle")}</h2>{proposals.length ? proposals.map((proposal) => <div key={proposal.id} className="space-y-2 rounded-lg border p-3"><p className="text-caption">{t("pendingLink", { from: [...space.persons, ...space.reviewPeople].find((person) => person.id === proposal.edge.from)?.name || "?", to: [...space.persons, ...space.reviewPeople].find((person) => person.id === proposal.edge.to)?.name || "?" })}</p>{canReview ? <div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => run(() => familyMutation(`${base}/relationship-proposals/${encodeURIComponent(proposal.id)}`, "PATCH", { decision: "confirmed" }))}>{t("approve")}</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => familyMutation(`${base}/relationship-proposals/${encodeURIComponent(proposal.id)}`, "PATCH", { decision: "declined" }))}>{workspace("decline")}</Button></div> : <p className="text-caption text-muted-foreground">{t("awaitingReview")}</p>}</div>) : <p className="text-caption text-muted-foreground">{t("noProposals")}</p>}<Button variant="outline" onClick={() => openDialog("relationship")}>{t("newRelationship")}</Button></CardContent></Card></div></TabsContent>
          {canReview && <TabsContent value="access" className="mt-4 space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-section font-semibold">{t("accessTitle")}</h2><p className="text-caption text-muted-foreground">{t("accessDescription")}</p></div><Button onClick={() => openDialog("invite")}>{t("inviteAccount")}</Button></div><div className="grid gap-4 lg:grid-cols-2"><Card><CardContent className="space-y-3"><h3 className="text-card-heading font-semibold">{t("pendingJoinRequests")}</h3>{joinRequests.length ? joinRequests.map((item) => <div key={item.userId} className="rounded-lg border p-3"><p lang={/[\u0980-\u09ff]/.test(item.user.displayName) ? "bn" : locale} className="text-nav font-medium">{item.user.displayName}</p><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => reviewJoinRequest(item.userId, "APPROVED")}>{t("approve")}</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => reviewJoinRequest(item.userId, "DECLINED")}>{workspace("decline")}</Button></div></div>) : <p className="text-caption text-muted-foreground">{t("noJoinRequests")}</p>}</CardContent></Card><Card><CardContent className="space-y-3"><h3 className="text-card-heading font-semibold">{t("sentInvitations")}</h3>{invitations.length ? invitations.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p lang={/[\u0980-\u09ff]/.test(item.targetUser.displayName) ? "bn" : locale} className="text-nav font-medium">{item.targetUser.displayName}</p><p className="text-caption text-muted-foreground">{t(`invitationStatus.${item.status}`)} · {format.dateTime(new Date(item.expiresAt), "short")}</p></div>{item.status === "OPEN" && <Button size="sm" variant="outline" disabled={busy} onClick={async () => { if (await run(() => familyMutation(`${base}/invitations/${encodeURIComponent(item.id)}`, "PATCH"))) { await loadAdmin(spaceId); setNotice(t("invitationRevoked")); } }}>{t("revokeInvitation")}</Button>}</div>) : <p className="text-caption text-muted-foreground">{t("noInvitations")}</p>}</CardContent></Card></div></TabsContent>}
        </Tabs>
      </>}
    </>}
    <Sheet open={mobileDetailsOpen} onOpenChange={setMobileDetailsOpen}><SheetContent side="bottom" showCloseButton={false} className="max-h-[85dvh] overflow-y-auto rounded-t-xl p-4 lg:hidden"><SheetHeader className="p-0"><SheetTitle>{treeText("detailsTitle")}</SheetTitle><SheetDescription className="sr-only">{workspace("personDetailsDescription")}</SheetDescription></SheetHeader><MemberDetails members={view === "tree" ? treeMembers : members} memberId={selectedId} showProfileLink hideHeading canEdit={canEditSelected} onEdit={() => { setMobileDetailsOpen(false); openDialog("edit"); }} onManageRelationships={() => { setMobileDetailsOpen(false); openDialog("relationship"); }} /><SheetClose asChild><Button type="button" variant="outline">{workspace("closeDetails")}</Button></SheetClose></SheetContent></Sheet>
    <Dialog open={Boolean(dialog)} onOpenChange={(open) => { if (!open && !busy) { setDialog(""); setError(""); setIssuedCode(""); } }}><DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{dialog === "transfer" ? t("transferDialogTitle") : t(`dialogs.${dialog || "create"}.title`)}</DialogTitle><DialogDescription>{dialog === "transfer" ? t("transferDialogDescription") : dialog === "edit" ? t("detailsEditDescription") : t(`dialogs.${dialog || "create"}.description`)}</DialogDescription></DialogHeader>{error && <p role="alert" className="rounded-lg border border-destructive p-3 text-caption text-destructive">{errorMessage()}</p>}
      {dialog === "duplicates" && selected && <form onSubmit={submitMerge} className="space-y-4">
        {duplicateCandidates === null ? <p role="status">{t("loading")}</p> : duplicateCandidates.length ? <>
          <div><Label htmlFor="duplicate-target">{t("mergeInto")}</Label><Select value={duplicateTargetId} onValueChange={setDuplicateTargetId}><SelectTrigger id="duplicate-target" className="mt-1 w-full"><SelectValue placeholder={t("chooseDuplicate")} /></SelectTrigger><SelectContent>{duplicateCandidates.map((person) => <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span>{person.birthYear ? ` · ${format.number(person.birthYear, { useGrouping: false })}` : ""}</SelectItem>)}</SelectContent></Select></div>
          <p className="text-caption text-muted-foreground">{t("mergeWarning")}</p><div><Label htmlFor="merge-confirmation">{t("confirmMergeName", { name: selected.name })}</Label><Input id="merge-confirmation" className="mt-1" value={mergeConfirmation} onChange={(event) => setMergeConfirmation(event.target.value)} autoComplete="off" /></div>
          <DialogActions busy={busy} disabled={!duplicateTargetId || mergeConfirmation !== selected.name} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={t("mergePeople")} />
        </> : <><p role="status" className="text-caption text-muted-foreground">{t("noDuplicates")}</p><Button type="button" variant="outline" onClick={() => setDialog("")}>{t("done")}</Button></>}
      </form>}
      {dialog === "undo" && undoTarget && <form onSubmit={submitUndo} className="space-y-4"><p className="text-caption text-muted-foreground">{t("undoMergeWarning", { source: undoTarget.source?.name || t("unknownPerson"), target: undoTarget.target?.name || t("unknownPerson") })}</p><DialogActions busy={busy} cancel={() => { setDialog(""); setUndoTarget(null); }} cancelText={t("cancel")} submitText={t("undoMerge")} /></form>}
      {dialog === "create" && <form onSubmit={submitCreate} className="space-y-4"><div><Label htmlFor="real-family-name">{workspace("familyName")}</Label><Input id="real-family-name" className="mt-1" required maxLength={80} value={familyName} onChange={(event) => setFamilyName(event.target.value)} /></div><div><Label htmlFor="real-self-name">{t("yourName")}</Label><Input id="real-self-name" className="mt-1" required maxLength={120} value={selfName} onChange={(event) => setSelfName(event.target.value)} /></div><DialogActions busy={busy} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={workspace("createFamily")} /></form>}
      {dialog === "join" && <form onSubmit={submitJoin} className="space-y-4"><div><Label htmlFor="real-join-code">{t("invitationCode")}</Label><Input id="real-join-code" className="mt-1" inputMode="numeric" autoComplete="off" maxLength={24} required value={joinCode} onChange={(event) => setJoinCode(event.target.value)} placeholder={t("codePlaceholder")} /></div><DialogActions busy={busy} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={t("requestJoin")} /></form>}
      {dialog === "add" && <form onSubmit={submitAdd} className="space-y-4"><div><Label htmlFor="real-person-name">{workspace("personName")}</Label><Input id="real-person-name" className="mt-1" required maxLength={120} value={personName} onChange={(event) => setPersonName(event.target.value)} /></div><PersonDetailsFields value={personDetails} onChange={setPersonDetails} allowRestricted={canReview} /><DialogActions busy={busy} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={workspace("addDraft")} /></form>}
      {dialog === "edit" && selected && <form onSubmit={submitEdit} className="space-y-4"><div><Label htmlFor="real-edit-name">{t("editSelected", { name: selected.name })}</Label><Input id="real-edit-name" className="mt-1" required maxLength={120} value={editName} onChange={(event) => setEditName(event.target.value)} /></div><PersonDetailsFields value={personDetails} onChange={setPersonDetails} /><DialogActions busy={busy} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={workspace("save")} /></form>}
      {dialog === "relationship" && <form onSubmit={submitRelationship} className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><PersonSelect id="real-from" label={workspace("fromPerson")} value={fromId} onChange={setFromId} members={members} /><PersonSelect id="real-to" label={workspace("toPerson")} value={toId} onChange={setToId} members={members} /></div><div className="space-y-2"><Label htmlFor="real-type">{workspace("relationshipType")}</Label><Select value={relationType} onValueChange={setRelationType}><SelectTrigger id="real-type"><SelectValue /></SelectTrigger><SelectContent>{RELATIONSHIP_TYPES.map((type) => <SelectItem key={type} value={type}>{workspace(`types.${type}`)}</SelectItem>)}</SelectContent></Select></div><DialogActions busy={busy} disabled={!fromId || !toId || fromId === toId} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={workspace("proposeLink")} /></form>}
      {dialog === "invite" && (issuedCode ? <div className="space-y-4"><p className="text-caption text-muted-foreground">{t("shareCodeNote")}</p><div><Label htmlFor="issued-code">{t("invitationCode")}</Label><Input id="issued-code" className="mt-1 font-mono" value={issuedCode} readOnly onFocus={(event) => event.target.select()} /></div><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(issuedCode); setNotice(t("codeCopied")); } catch { setError("copyFailed"); } }}>{t("copyCode")}</Button><Button onClick={() => { setDialog(""); setIssuedCode(""); }}>{t("done")}</Button></div></div> : <form onSubmit={submitInvitation} className="space-y-4"><div><Label htmlFor="invite-target-id">{t("targetAccountId")}</Label><Input id="invite-target-id" className="mt-1" autoComplete="off" required maxLength={36} value={inviteTargetId} onChange={(event) => setInviteTargetId(event.target.value)} /><p className="mt-2 text-caption text-muted-foreground">{t("targetAccountHint")} <Link href="/settings" className="font-medium text-primary underline-offset-4 hover:underline">{t("accountIdLocation")}</Link></p></div><DialogActions busy={busy} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={t("createInvitation")} /></form>)}
      {dialog === "transfer" && <form onSubmit={submitTransfer} className="space-y-4"><p className="text-caption text-muted-foreground">{t("transferWarning")}</p>{transferTargets.length ? <><div><Label htmlFor="new-owner">{t("newOwner")}</Label><Select value={transferTargetId} onValueChange={setTransferTargetId}><SelectTrigger id="new-owner" className="mt-1 w-full"><SelectValue placeholder={t("chooseOwner")} /></SelectTrigger><SelectContent>{transferTargets.map((item) => <SelectItem key={item.userId} value={item.userId}><span lang={/[\u0980-\u09ff]/.test(item.user.displayName) ? "bn" : locale}>{item.user.displayName}</span></SelectItem>)}</SelectContent></Select></div><div><Label htmlFor="transfer-confirmation">{t("confirmSpaceName", { name: space?.name || "" })}</Label><Input id="transfer-confirmation" className="mt-1" value={transferConfirmation} onChange={(event) => setTransferConfirmation(event.target.value)} autoComplete="off" required /></div><DialogActions busy={busy} disabled={!transferTargetId || transferConfirmation !== space?.name} cancel={() => setDialog("")} cancelText={t("cancel")} submitText={t("confirmTransfer")} /></> : <><p role="status" className="text-caption text-muted-foreground">{t("noTransferTargets")}</p><Button type="button" variant="outline" onClick={() => setDialog("")}>{t("done")}</Button></>}</form>}
    </DialogContent></Dialog>
  </main>;
}

function DialogActions({ busy, disabled, cancel, cancelText, submitText }) {
  return <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={cancel}>{cancelText}</Button><Button type="submit" disabled={busy || disabled}>{submitText}</Button></div>;
}

function PersonSelect({ id, label, value, onChange, members }) {
  const t = useTranslations("FamilyWorkspace");
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id}><SelectValue placeholder={t("choosePerson")} /></SelectTrigger><SelectContent>{members.map((person) => <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span></SelectItem>)}</SelectContent></Select></div>;
}
