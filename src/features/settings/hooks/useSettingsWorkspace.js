"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import { useRouter } from "@/i18n/navigation";

export function useSettingsWorkspace() {
  const t = useTranslations("Settings");
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const email = session?.user?.email || "";
  const emailVerified = Boolean(session?.user?.emailVerified);

  const [settings, setSettings] = useState({
    familyInvitationAlerts: true,
    familyReviewAlerts: true,
    revision: 0,
    ownedSpaces: [],
  });
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [comfortLarge, setComfortLarge] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("familytree:comfort") === "large";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (sessionPending) return undefined;
    if (!session?.user?.id) {
      queueMicrotask(() => {
        setSettings({
          familyInvitationAlerts: true,
          familyReviewAlerts: true,
          revision: 0,
          ownedSpaces: [],
        });
      });
      return undefined;
    }
    let alive = true;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (alive) {
        setLoading(true);
        setLoadError(false);
      }
    });
    fetch("/api/settings", { cache: "no-store", signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("settings_fetch_failed");
        return res.json();
      })
      .then((data) => {
        if (alive && data && typeof data.revision === "number") {
          setSettings({
            familyInvitationAlerts: Boolean(data.familyInvitationAlerts),
            familyReviewAlerts: Boolean(data.familyReviewAlerts),
            revision: data.revision,
            ownedSpaces: Array.isArray(data.ownedSpaces)
              ? data.ownedSpaces
              : [],
          });
        }
      })
      .catch((error) => {
        if (error?.name !== "AbortError" && alive) setLoadError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [sessionPending, session?.user?.id]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.comfort = comfortLarge ? "large" : "normal";
    try {
      window.localStorage.setItem(
        "familytree:comfort",
        comfortLarge ? "large" : "normal"
      );
    } catch {
      // ignore storage errors
    }
  }, [comfortLarge]);

  async function savePreferences() {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          familyInvitationAlerts: settings.familyInvitationAlerts,
          familyReviewAlerts: settings.familyReviewAlerts,
          revision: settings.revision,
        }),
      });
      if (!res.ok) {
        toast.error(t("saveError"));
        return;
      }
      const updated = await res.json();
      setSettings({
        familyInvitationAlerts: Boolean(updated.familyInvitationAlerts),
        familyReviewAlerts: Boolean(updated.familyReviewAlerts),
        revision: updated.revision ?? settings.revision + 1,
        ownedSpaces: Array.isArray(updated.ownedSpaces)
          ? updated.ownedSpaces
          : settings.ownedSpaces,
      });
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/settings/export", { cache: "no-store" });
      if (!res.ok) {
        toast.error(t("exportError"));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "familytree-account-export.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(t("exportRequested"));
    } catch {
      toast.error(t("exportError"));
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    if (settings.ownedSpaces.length > 0) {
      toast.error(t("ownedSpacesDeleteRequired"));
      return false;
    }
    try {
      const result = await authClient.deleteUser({
        callbackURL: "/",
      });
      if (result?.error) {
        toast.error(t("deleteError"));
        return false;
      }
      toast.success(t("deleted"));
      router.push("/");
      return true;
    } catch {
      toast.error(t("deleteError"));
      return false;
    }
  }

  return {
    email,
    emailVerified,
    settings,
    setSettings,
    saving,
    exporting,
    loading,
    loadError,
    comfortLarge,
    setComfortLarge,
    savePreferences,
    handleExport,
    handleDeleteAccount,
  };
}
