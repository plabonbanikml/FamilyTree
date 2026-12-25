"use client";

import { useCallback, useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Copy, KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LocalSecuritySection() {
  const t = useTranslations("Auth.localSecurity");
  const format = useFormatter();

  const [status, setStatus] = useState({
    totpEnabled: false,
    totpVerifiedAt: null,
    recoveryCodesRemaining: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [enrollment, setEnrollment] = useState(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [plainCodes, setPlainCodes] = useState(null);

  const [disableMode, setDisableMode] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const loadStatus = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, []);

  useEffect(() => {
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
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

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

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
            {t("settingsTitle")}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("settingsDesc")}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${
            status.totpEnabled
              ? "bg-success-soft text-success"
              : "bg-secondary-surface text-muted-foreground"
          }`}
        >
          {loading
            ? "…"
            : status.totpEnabled
              ? t("statusEnabled")
              : t("statusDisabled")}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs">
        <span className="flex items-center gap-2 font-medium text-foreground">
          <KeyRound aria-hidden="true" className="size-4 text-primary" />
          {t("remainingCodes", {
            count: format.number(status.recoveryCodesRemaining),
          })}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          className="rounded-xl text-xs"
          onClick={regenerateCodes}
        >
          {t("regenerateCodes")}
        </Button>
      </div>

      {plainCodes && (
        <div className="space-y-3 rounded-xl border border-primary/25 bg-primary-soft/35 p-4">
          <p className="text-xs font-semibold text-foreground">
            {t("recoverySaveNotice")}
          </p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {plainCodes.map((code) => (
              <li
                key={code}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-center font-mono text-xs font-semibold tracking-wider text-foreground"
              >
                {code}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={copyCodes}>
              <Copy aria-hidden="true" className="size-3.5" />
              {t("copyCodes")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setPlainCodes(null)}
            >
              {t("dismissCodes")}
            </Button>
          </div>
        </div>
      )}

      {!status.totpEnabled && !enrollment && (
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={startTotp}
          className="rounded-xl text-xs"
        >
          <ShieldCheck aria-hidden="true" className="size-4" />
          {t("enableTotp")}
        </Button>
      )}

      {enrollment && (
        <form
          onSubmit={confirmTotp}
          className="space-y-3 rounded-xl border border-border bg-secondary-surface/50 p-4"
        >
          <p className="text-xs font-semibold text-foreground">
            {t("scanQrTitle")}
          </p>
          <p className="text-xs text-muted-foreground">{t("scanQrDesc")}</p>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(enrollment.qrSvg)}`}
              alt={t("qrAlt")}
              width={160}
              height={160}
              className="size-40 rounded-lg border border-border bg-white p-2"
            />
            <div className="space-y-1.5 text-xs">
              <p className="text-muted-foreground">{t("manualSecretLabel")}</p>
              <code className="block rounded-md border border-border bg-card px-2.5 py-1.5 font-mono text-xs text-foreground break-all">
                {enrollment.secret}
              </code>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-40 flex-1 space-y-1">
              <Label htmlFor="settings-totp-confirm" className="text-xs">
                {t("totpCodeLabel")}
              </Label>
              <Input
                id="settings-totp-confirm"
                inputMode="numeric"
                placeholder="000000"
                value={confirmCode}
                onChange={(e) =>
                  setConfirmCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
              />
            </div>
            <Button type="submit" size="sm" disabled={busy}>
              {t("confirmTotp")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEnrollment(null)}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      )}

      {status.totpEnabled && !disableMode && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => setDisableMode(true)}
          className="rounded-xl text-xs"
        >
          <ShieldOff aria-hidden="true" className="size-4" />
          {t("disableTotp")}
        </Button>
      )}

      {status.totpEnabled && disableMode && (
        <form
          onSubmit={handleDisableTotp}
          className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="disable-totp-password" className="text-xs">
                {t("currentPasswordLabel")}
              </Label>
              <Input
                id="disable-totp-password"
                type="password"
                required
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="disable-totp-code" className="text-xs">
                {t("totpOrRecoveryLabel")}
              </Label>
              <Input
                id="disable-totp-code"
                required
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="destructive" disabled={busy}>
              {t("confirmDisableTotp")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDisableMode(false)}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
