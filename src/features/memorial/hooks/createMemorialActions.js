import { toast } from "sonner";
import { getMemorialWorkspaceChanges } from "@/features/memorial/workspaceState";

export function createMemorialActions({
  t,
  state,
  baseState,
  isLocked,
  sessionUserImage,
  pendingDeleteItem,
  apiCall,
  loadMemorial,
  setEditingItem,
  setDialogOpen,
  setPendingDeleteItem,
  setSimProtocolOverride,
  setTab,
}) {
  async function handleCreateArchive({
    displayName,
    spaceId,
    epitaph,
    coolingDays,
  }) {
    const res = await apiCall("/api/memorial", {
      method: "POST",
      body: JSON.stringify({
        displayName,
        spaceId,
        epitaph: epitaph || "",
        coolingDays,
        portraitUrl: sessionUserImage || null,
      }),
    });
    if (!res) return;
    await loadMemorial();
    toast.success(t("onboarding.createdToast"));
  }

  async function handleSaveItem(saved) {
    const isEdit = Boolean(saved.id);
    const payload = {
      category: String(saved.category || "notes").toUpperCase(),
      title: saved.title,
      year: saved.year || "",
      summary: saved.summary,
      visibility: String(saved.visibility || "private").toUpperCase(),
      allowAi: Boolean(saved.allowAi),
      media: Array.isArray(saved.media)
        ? saved.media.map((item) => ({
            id: item.id,
            kind: item.kind,
            name: item.name,
            type: item.type,
            size: item.size,
            url: item.url,
          }))
        : [],
    };
    const res = await apiCall(
      isEdit
        ? `/api/memorial/entries/${encodeURIComponent(saved.id)}`
        : "/api/memorial/entries",
      { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(payload) }
    );
    if (!res) return false;
    await loadMemorial();
    toast.success(isEdit ? t("notices.itemUpdated") : t("notices.itemAdded"));
    setEditingItem(null);
    return true;
  }

  async function handleConfirmDeleteItem() {
    if (!pendingDeleteItem) return;
    const res = await apiCall(
      `/api/memorial/entries/${encodeURIComponent(pendingDeleteItem.id)}`,
      { method: "DELETE" }
    );
    if (!res) return;
    setPendingDeleteItem(null);
    await loadMemorial();
    toast.success(t("notices.itemDeleted"));
  }

  async function toggleItemMemorial(id) {
    if (isLocked) return;
    const item = baseState.items.find((e) => e.id === id);
    if (!item) return;
    const nextVisibility = item.visibility === "memorial" ? "PRIVATE" : "MEMORIAL";
    const res = await apiCall(`/api/memorial/entries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({
        visibility: nextVisibility,
        allowAi: nextVisibility === "MEMORIAL" ? item.allowAi : false,
      }),
    });
    if (res) await loadMemorial();
  }

  async function toggleItemAi(id) {
    if (isLocked) return;
    const item = baseState.items.find((e) => e.id === id);
    if (!item || item.visibility !== "memorial") return;
    const res = await apiCall(`/api/memorial/entries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ allowAi: !item.allowAi }),
    });
    if (res) await loadMemorial();
  }

  function openPromptDialog(prompt) {
    if (isLocked) return;
    setEditingItem({
      id: null,
      category: prompt.category,
      title: t(`prompts.${prompt.id}.title`),
      year: prompt.year,
      summary: "",
      visibility: "private",
      allowAi: false,
      media: [],
    });
    setDialogOpen(true);
  }

  async function handleDisputeAlive() {
    const res = await apiCall("/api/memorial/reports/dispute", {
      method: "POST",
      body: JSON.stringify({ action: "freeze" }),
    });
    if (!res) return;
    setSimProtocolOverride(null);
    await loadMemorial();
    toast.success(t("sim.frozenToast"));
  }

  async function handleSwitchSpace(targetSpace) {
    const res = await apiCall("/api/memorial", {
      method: "PATCH",
      body: JSON.stringify({ spaceId: targetSpace.id }),
    });
    if (!res) return;
    await loadMemorial();
    toast.success(t("consent.spaceSwitchedToast", { space: targetSpace.name }));
  }

  async function handleDeleteArchive() {
    const res = await apiCall("/api/memorial", { method: "DELETE" });
    if (!res) return;
    setSimProtocolOverride(null);
    setTab("archive");
    await loadMemorial();
    toast.success(t("consent.archiveDeletedToast"));
  }

  async function handleToggleCandle() {
    if (!baseState.profileId || baseState.stage !== "published") return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/candle`,
      { method: "POST", body: "{}" }
    );
    if (res) await loadMemorial();
  }

  async function handleAddTribute(tribute) {
    if (!baseState.profileId) return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/tributes`,
      {
        method: "POST",
        body: JSON.stringify({
          relationLabel: tribute.relation || null,
          message: tribute.message || "",
        }),
      }
    );
    if (res) {
      await loadMemorial();
      toast.success(t("notices.tributePosted"));
    }
  }

  async function handleDeleteTribute(tributeId) {
    if (!baseState.profileId) return;
    const res = await apiCall(
      `/api/memorial/public/${encodeURIComponent(baseState.profileId)}/tributes/${encodeURIComponent(tributeId)}`,
      { method: "DELETE" }
    );
    if (res) {
      await loadMemorial();
      toast.success(t("family.tributeDeletedToast"));
    }
  }

  // Handles both real DB consent/settings updates and local Dry-Run Simulation updates
  function updateMemorialState(updater) {
    const next = updater(state);
    if (!next) return;

    const changes = getMemorialWorkspaceChanges(state, next);
    if (changes.dryRunProtocol) {
      setSimProtocolOverride(changes.dryRunProtocol);
      return;
    }

    if (changes.verifierIds) {
      apiCall("/api/memorial/verifiers", {
        method: "PUT",
        body: JSON.stringify({ verifierIds: changes.verifierIds }),
      }).then((res) => {
        if (res) loadMemorial();
      });
    }

    if (changes.profileUpdate) {
      apiCall("/api/memorial", {
        method: "PATCH",
        body: JSON.stringify(changes.profileUpdate),
      }).then((res) => {
        if (res) loadMemorial();
      });
    }
  }

  return {
    handleCreateArchive,
    handleSaveItem,
    handleConfirmDeleteItem,
    toggleItemMemorial,
    toggleItemAi,
    openPromptDialog,
    handleDisputeAlive,
    handleSwitchSpace,
    handleDeleteArchive,
    handleToggleCandle,
    handleAddTribute,
    handleDeleteTribute,
    updateMemorialState,
  };
}
