"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { KeyRound, LockKeyhole, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_PIN_ATTEMPTS } from "@/features/death-vault/utils";

export function VaultLockScreen({
  itemCount,
  failedAttempts = 0,
  lockedUntil = null,
  onVerifyPin,
  onResetPinWithKey,
}) {
  const t = useTranslations("DeathVault");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [enteredKey, setEnteredKey] = useState("");
  const [newPin, setNewPin] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [nowTs, setNowTs] = useState(() => Date.now());

  const lockedUntilMs =
    typeof lockedUntil === "string"
      ? new Date(lockedUntil).getTime()
      : lockedUntil;
  const isLockedOut = Boolean(lockedUntilMs && nowTs < lockedUntilMs);
  const remainingMinutes = isLockedOut
    ? Math.max(1, Math.ceil((lockedUntilMs - nowTs) / 60000))
    : 0;

  useEffect(() => {
    if (!lockedUntilMs || Date.now() >= lockedUntilMs) return undefined;
    const timer = window.setInterval(() => setNowTs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [lockedUntilMs]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLockedOut || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await onVerifyPin(pin.trim());
      if (res?.ok) {
        setPin("");
        return;
      }
      setPin("");
      if (res?.code === "pinLockedOut") {
        setError(t("lockoutError"));
      } else {
        const remaining = Math.max(0, MAX_PIN_ATTEMPTS - (failedAttempts + 1));
        setError(
          remaining <= 0
            ? t("lockoutError")
            : t("wrongPinAttempts", { remaining })
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRecoverPin(event) {
    event.preventDefault();
    if (busy) return;
    const cleanedKey = enteredKey.trim().toUpperCase();
    const cleanedPin = newPin.trim();
    if (!cleanedKey) {
      setRecoveryError(t("recoveryKeyInvalid"));
      return;
    }
    if (cleanedPin && !/^\d{4,6}$/.test(cleanedPin)) {
      setRecoveryError(t("onboarding.pinInvalid"));
      return;
    }
    setBusy(true);
    setRecoveryError("");
    try {
      const res = await onResetPinWithKey(cleanedKey, cleanedPin || null);
      if (res?.ok) {
        setRecoveryMode(false);
        setEnteredKey("");
        setNewPin("");
        return;
      }
      setRecoveryError(t("recoveryKeyInvalid"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-xs">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-6 grid select-none gap-3 opacity-35 blur-[6px] sm:grid-cols-3"
      >
        <div className="h-24 rounded-xl border border-border bg-secondary-surface" />
        <div className="h-24 rounded-xl border border-border bg-secondary-surface" />
        <div className="h-24 rounded-xl border border-border bg-secondary-surface" />
      </div>

      <div className="relative mx-auto max-w-sm space-y-4 rounded-2xl border border-border bg-card/95 p-6 shadow-md backdrop-blur-md">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-2xs">
          <LockKeyhole aria-hidden="true" className="size-6" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-foreground">{t("lockedTitle")}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {t("lockedPinDescription", { count: itemCount })}
          </p>
        </div>

        {!recoveryMode ? (
          <>
            {isLockedOut && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-left text-xs text-destructive">
                <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p>{t("pinLockedOutBanner", { minutes: remainingMinutes })}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={6}
                disabled={isLockedOut || busy}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError("");
                }}
                placeholder={t("enterPinPlaceholder")}
                aria-label={t("enterPinPlaceholder")}
                className="h-11 rounded-xl text-center font-mono text-lg tracking-[0.4em]"
              />
              {error && <p className="text-xs font-medium text-destructive">{error}</p>}
              <Button type="submit" disabled={isLockedOut || busy || !pin.trim()} className="w-full gap-1.5 rounded-xl">
                <KeyRound aria-hidden="true" className="size-4" />
                {t("unlockVault")}
              </Button>
            </form>

            <button
              type="button"
              onClick={() => {
                setRecoveryMode(true);
                setError("");
              }}
              className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
            >
              {t("forgotPinBtn")}
            </button>
          </>
        ) : (
          <form onSubmit={handleRecoverPin} className="space-y-3 text-left">
            <p className="text-xs leading-relaxed text-muted-foreground">{t("recoveryDesc")}</p>
            <div className="space-y-1">
              <Label htmlFor="recovery-access-key" className="text-xs font-semibold text-foreground">
                {t("recoveryKeyLabel")}
              </Label>
              <Input
                id="recovery-access-key"
                disabled={busy}
                value={enteredKey}
                onChange={(e) => {
                  setEnteredKey(e.target.value);
                  if (recoveryError) setRecoveryError("");
                }}
                placeholder="FT-VAULT-XXXX-XXXX-XXXX"
                className="rounded-xl font-mono text-xs uppercase"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="recovery-new-pin" className="text-xs font-semibold text-foreground">
                {t("recoveryNewPinLabel")}
              </Label>
              <Input
                id="recovery-new-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                disabled={busy}
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (recoveryError) setRecoveryError("");
                }}
                placeholder={t("recoveryNewPinPlaceholder")}
                className="rounded-xl font-mono tracking-[0.25em]"
              />
            </div>
            {recoveryError && <p className="text-xs font-medium text-destructive">{recoveryError}</p>}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setRecoveryMode(false)}
                className="flex-1 rounded-xl"
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={busy} className="flex-1 rounded-xl">
                {t("recoverySubmitBtn")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
