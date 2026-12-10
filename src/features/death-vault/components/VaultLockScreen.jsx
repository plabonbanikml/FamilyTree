"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function VaultLockScreen({ expectedPin, itemCount, onUnlock }) {
  const t = useTranslations("DeathVault");
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (pin.trim() === expectedPin) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface px-6 py-12 text-center shadow-xs">
      {/* Subtle blurred placeholder cards in background to evoke sealed private vault */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-6 grid select-none gap-3 opacity-35 blur-[6px] sm:grid-cols-3">
        <div className="h-24 rounded-xl border bg-secondary-surface" />
        <div className="h-24 rounded-xl border bg-secondary-surface" />
        <div className="h-24 rounded-xl border bg-secondary-surface" />
      </div>

      <div className="relative mx-auto max-w-sm space-y-4 rounded-2xl border border-border/90 bg-white/95 p-6 shadow-md backdrop-blur-md dark:bg-card/95">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-2xs">
          <LockKeyhole aria-hidden="true" className="size-6" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-foreground">{t("lockedTitle")}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {t("lockedPinDescription", { count: itemCount })}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (error) setError(false);
            }}
            placeholder={t("enterPinPlaceholder")}
            aria-label={t("enterPinPlaceholder")}
            className="h-11 rounded-xl text-center font-mono text-lg tracking-[0.4em]"
          />
          {error && <p className="text-xs font-medium text-destructive">{t("wrongPin")}</p>}
          <Button type="submit" className="w-full gap-1.5 rounded-xl">
            <KeyRound aria-hidden="true" className="size-4" />
            {t("unlockVault")}
          </Button>
        </form>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary-surface/80 px-3 py-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-primary" />
            {t("demoPinHint", { pin: expectedPin })}
          </span>
          <button
            type="button"
            onClick={onUnlock}
            className="font-semibold text-primary underline-offset-2 hover:underline"
          >
            {t("quickUnlock")}
          </button>
        </div>
      </div>
    </section>
  );
}
