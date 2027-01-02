"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";

export function useLocalSecurity(t) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const [status, setStatus] = useState({
    totpEnabled: false,
    totpVerifiedAt: null,
    recoveryCodesRemaining: 0,
  });
  const [loadedUserId, setLoadedUserId] = useState(null);
  const [busy, setBusy] = useState(false);

  const [enrollment, setEnrollment] = useState(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [plainCodes, setPlainCodes] = useState(null);

  const [disableMode, setDisableMode] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const loadStatus = useCallback(async () => {
    if (!sessionUserId) return;
    try {
      const res = await fetch("/api/auth/local/security", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setStatus({
        totpEnabled: Boolean(data?.totpEnabled),
        totpVerifiedAt: data?.totpVerifiedAt || null,
        recoveryCodesRemaining: Number(data?.recoveryCodesRemaining || 0),
      });
    } finally {
      setLoadedUserId(sessionUserId);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    let alive = true;
    fetch("/api/auth/local/security", { cache: "no-store" })
      .then(async (res) => {
        if (!alive || !res.ok) return;
        const data = await res.json();
        if (!alive) return;
        setStatus({
          totpEnabled: Boolean(data?.totpEnabled),
          totpVerifiedAt: data?.totpVerifiedAt || null,
          recoveryCodesRemaining: Number(data?.recoveryCodesRemaining || 0),
        });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadedUserId(sessionUserId);
      });
    return () => {
      alive = false;
    };
  }, [sessionPending, sessionUserId]);

  const loading = sessionPending || (Boolean(sessionUserId) && loadedUserId !== sessionUserId);

  async function startTotp() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/local/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "startTotp" }),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      const data = await res.json();
      setEnrollment(data);
      setConfirmCode("");
    } catch {
      toast.error(t("actionError"));
    } finally {
      setBusy(false);
    }
  }

  async function confirmTotp(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(confirmCode.trim())) {
      toast.error(t("invalidFactor"));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/local/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirmTotp",
          code: confirmCode.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(t("invalidFactor"));
        return;
      }
      setEnrollment(null);
      setConfirmCode("");
      if (Array.isArray(data?.recoveryCodes) && data.recoveryCodes.length > 0) {
        setPlainCodes(data.recoveryCodes);
      }
      await loadStatus();
      toast.success(t("totpEnabledToast"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setBusy(false);
    }
  }

  async function handleDisableTotp(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const clean = disableCode.trim();
      const isTotp = /^\d{6}$/.test(clean);
      const res = await fetch("/api/auth/local/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disableTotp",
          password: disablePassword,
          ...(isTotp ? { totpCode: clean } : { recoveryCode: clean }),
        }),
      });
      if (!res.ok) {
        toast.error(t("invalidFactor"));
        return;
      }
      setDisableMode(false);
      setDisablePassword("");
      setDisableCode("");
      await loadStatus();
      toast.success(t("totpDisabledToast"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setBusy(false);
    }
  }

  async function regenerateCodes() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/local/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerateRecoveryCodes" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data?.codes)) {
        toast.error(t("actionError"));
        return;
      }
      setPlainCodes(data.codes);
      await loadStatus();
      toast.success(t("codesRegeneratedToast"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setBusy(false);
    }
  }

  async function copyCodes() {
    if (!plainCodes?.length) return;
    try {
      await navigator.clipboard.writeText(plainCodes.join("\n"));
      toast.success(t("codesCopied"));
    } catch {
      toast.error(t("actionError"));
    }
  }

  return {
    status,
    loading,
    busy,
    enrollment,
    setEnrollment,
    confirmCode,
    setConfirmCode,
    plainCodes,
    setPlainCodes,
    disableMode,
    setDisableMode,
    disablePassword,
    setDisablePassword,
    disableCode,
    setDisableCode,
    startTotp,
    confirmTotp,
    handleDisableTotp,
    regenerateCodes,
    copyCodes,
  };
}
