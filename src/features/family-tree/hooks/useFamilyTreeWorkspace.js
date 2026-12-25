"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import {
  activeSpaces,
  replaceSessionFamilySpaces,
  updateWorkspace,
  useFamilyWorkspace,
} from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { exportSpaceToGedcom, parseGedcomToSpace } from "@/features/family-tree/utils/gedcom";
import {
  dbSpaceFromResponse,
  useFamilyTreeSpace,
} from "@/features/family-tree/hooks/useFamilyTreeSpace";
import { useFamilyTreeKinship } from "@/features/family-tree/hooks/useFamilyTreeKinship";

export { useFamilyTreeSpace, useFamilyTreeKinship };

function displayTreeSpaces(state) {
  const activeDemoSpaces = activeSpaces(state, DEMO_ACCOUNT_ID);
  return state.spaces.filter((space) => space.isDbSpace || activeDemoSpaces.includes(space));
}

export function useFamilyTreeWorkspace() {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const real = useTranslations("RealFamilyTree");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName = session?.user?.name || session?.user?.displayName || session?.user?.email?.split("@")[0] || "Family Member";
  const { state: workspaceState, storage } = useFamilyWorkspace();
  const [verifiedSessionUserId, setVerifiedSessionUserId] = useState(null);
  const dbLoadRef = useRef(0);
  const state = useMemo(() => ({
    ...workspaceState,
    spaces: workspaceState.spaces.filter((space) => !space.isDbSpace || verifiedSessionUserId === sessionUserId),
  }), [workspaceState, verifiedSessionUserId, sessionUserId]);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [spacesDrawerOpen, setSpacesDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const reloadDbSpaces = useCallback(async (selectSpaceId = null, signal = undefined) => {
    const requestId = ++dbLoadRef.current;
    if (!sessionUserId) {
      replaceSessionFamilySpaces([]);
      setLoadError(false);
      return [];
    }
    try {
      const listRes = await fetch("/api/family-spaces", { cache: "no-store", signal });
      if (!listRes.ok) throw new Error("generic");
      const list = await listRes.json();
      if (signal?.aborted || requestId !== dbLoadRef.current) return [];
      if (!Array.isArray(list)) throw new Error("generic");
      const retryable = new Set();
      const details = await Promise.all(list.map(async (sp) => {
        if (typeof sp?.id !== "string") return null;
        try {
          const response = await fetch(`/api/family-spaces/${sp.id}?limit=2000`, { cache: "no-store", signal });
          if (response.ok) {
            const data = await response.json();
            if (data?.id === sp.id && Array.isArray(data.persons)) return dbSpaceFromResponse(data);
          } else if (response.status < 500 && response.status !== 429) {
            return null;
          }
        } catch {
          // A temporary network or response failure can be retried within this session.
        }
        retryable.add(sp.id);
        return null;
      }));
      if (signal?.aborted || requestId !== dbLoadRef.current) return [];
      const dbSpaces = details.filter(Boolean);
      setLoadError(dbSpaces.length !== list.length);
      replaceSessionFamilySpaces(dbSpaces, retryable);
      setVerifiedSessionUserId(sessionUserId);
      if (selectSpaceId) {
        updateWorkspace((current) => ({ ...current, activeSpaceId: selectSpaceId }));
      }
      return dbSpaces;
    } catch (error) {
      if (!signal?.aborted && requestId === dbLoadRef.current) setLoadError(true);
      throw error;
    }
  }, [sessionUserId]);

  const retryLoadSpaces = useCallback(() => reloadDbSpaces().catch(() => {}), [reloadDbSpaces]);

  useEffect(() => {
    replaceSessionFamilySpaces([]);
    if (sessionPending || !sessionUserId) return undefined;

    const controller = new AbortController();
    reloadDbSpaces(null, controller.signal).catch(() => {
      if (!controller.signal.aborted) replaceSessionFamilySpaces([]);
    });
    return () => {
      controller.abort();
      dbLoadRef.current += 1;
      replaceSessionFamilySpaces([]);
    };
  }, [sessionPending, sessionUserId, reloadDbSpaces]);

  const displaySpaces = displayTreeSpaces(state);
  const preferredSpace = useMemo(() => {
    const active = displaySpaces.find((item) => item.id === state.activeSpaceId);
    return active || displaySpaces[0] || null;
  }, [displaySpaces, state.activeSpaceId]);

  function onAction(action) {
    try {
      action();
      setNotice(null);
      return true;
    } catch (error) {
      const key = `errors.${error.message}`;
      const message = t.has(key) ? t(key) : tree.has(key) ? tree(key) : real.has(key) ? real(key) : t("errors.generic");
      setNotice(message);
      toast.error(message);
      return false;
    }
  }

  function switchSpace(id) {
    return onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })));
  }

  function openSpaces() {
    setSpacesDrawerOpen(true);
  }

  async function handleExportGedcom() {
    if (!preferredSpace || exporting) return;
    setExporting(true);
    try {
      if (preferredSpace.isDbSpace) {
        const response = await fetch(`/api/family-spaces/${preferredSpace.id}/gedcom`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || typeof result?.gedcom !== "string" || !Number.isSafeInteger(result.count) ||
            result.count < 0 || (result.gedcom.match(/^0 @[^@\r\n]+@ INDI\r?$/gm) || []).length !== result.count) {
          throw new Error("gedcomExportFailed");
        }
        downloadGedcom(result.gedcom, result.spaceName, result.count);
      } else {
        const count = preferredSpace.persons.filter((person) => !person.draft).length;
        downloadGedcom(exportSpaceToGedcom(preferredSpace), preferredSpace.name, count);
      }
    } catch {
      toast.error(tree("gedcomExportFailed"));
    } finally {
      setExporting(false);
    }
  }

  function downloadGedcom(content, name, count) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = String(name || "family-tree")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "family-tree"}.ged`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success(tree("gedcomExportedToast", { name, count }));
  }

  async function handleImportGedcom(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || importing) return;
    setImporting(true);
    try {
      const gedcom = await file.text();
      if (preferredSpace?.isDbSpace) {
        if (!["OWNER", "ADMIN"].includes(preferredSpace.role)) throw new Error("forbidden");
        const response = await fetch(`/api/family-spaces/${preferredSpace.id}/gedcom`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gedcom, name: file.name }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "generic");
        if (!Number.isInteger(result?.importedPeople) || !Number.isInteger(result?.importedLinks)) {
          throw new Error("generic");
        }
        toast.success(tree("gedcomImportedToast", {
          name: file.name, count: result.importedPeople, links: result.importedLinks,
        }));
        setSpacesDrawerOpen(false);
        // The import is already committed. A failed refresh should offer a reload,
        // never suggest repeating the import.
        await reloadDbSpaces().catch(() => {});
        return;
      }
      const importedSpace = parseGedcomToSpace(gedcom, file.name, DEMO_ACCOUNT_ID);
      const saved = onAction(() => updateWorkspace((current) => ({
        ...current,
        activeSpaceId: importedSpace.id,
        spaces: [...current.spaces, importedSpace],
      })));
      if (!saved) return;
      toast.success(tree("gedcomImportedToast", {
        name: importedSpace.name, count: importedSpace.persons.length, links: importedSpace.relationships.length,
      }));
      setSpacesDrawerOpen(false);
    } catch (error) {
      if (error.message === "gedcomEmpty") toast.error(tree("gedcomInvalidError"));
      else onAction(() => { throw error; });
    } finally {
      setImporting(false);
    }
  }

  return {
    t,
    tree,
    state,
    storage,
    notice,
    loadError,
    spacesDrawerOpen,
    setSpacesDrawerOpen,
    displaySpaces,
    preferredSpace,
    sessionUserId,
    sessionUserName,
    reloadDbSpaces,
    retryLoadSpaces,
    onAction,
    switchSpace,
    openSpaces,
    handleExportGedcom,
    exporting,
    importing,
    handleImportGedcom,
  };
}
