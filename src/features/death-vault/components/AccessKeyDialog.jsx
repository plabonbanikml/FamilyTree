"use client";

import { useTranslations } from "next-intl";
import { Copy, KeyRound, Printer, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AccessKeyDialog({
  open,
  onOpenChange,
  accessKey,
  vaultTitle,
  spaceName,
  trustedVerifiers = [],
  onRotateKey,
}) {
  const t = useTranslations("DeathVault");

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(accessKey);
      toast.success(t("accessKey.copied"));
    } catch {
      toast.info(accessKey);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-foreground">
              <KeyRound aria-hidden="true" className="size-4" />
            </span>
            {t("accessKey.title")}
          </DialogTitle>
          <DialogDescription>{t("accessKey.subtitle")}</DialogDescription>
        </DialogHeader>

        {/* Q27: 1-page Printable Emergency Key Card — zero private item notes */}
        <div
          data-vault-print-card="true"
          className="space-y-4 rounded-2xl border-2 border-dashed border-brand-accent/50 bg-brand-accent-soft/40 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="truncate font-bold text-foreground">{vaultTitle}</p>
              {spaceName && <p className="text-[11px] text-muted-foreground">{spaceName}</p>}
            </div>
            <span className="rounded-full bg-brand-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-accent-foreground">
              {t("accessKey.kitBadge")}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface px-4 py-3.5 text-center shadow-2xs">
            <p className="font-mono text-base font-bold tracking-[0.14em] text-primary sm:text-lg">
              {accessKey}
            </p>
          </div>

          <div className="space-y-1.5 rounded-xl border border-border bg-surface/90 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Users aria-hidden="true" className="size-3.5 text-primary" />
              {t("accessKey.verifiersHeading")}
            </p>
            {trustedVerifiers.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {trustedVerifiers.map((person) => (
                  <li
                    key={person.id}
                    className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {person.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-muted-foreground">{t("accessKey.noVerifiersYet")}</p>
            )}
          </div>

          <div className="space-y-1.5 rounded-xl border border-border bg-surface/90 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("accessKey.stepsHeading")}
            </p>
            <ol className="list-inside list-decimal space-y-1 text-[11px] leading-relaxed text-foreground">
              <li>{t("accessKey.step1")}</li>
              <li>{t("accessKey.step2")}</li>
              <li>{t("accessKey.step3")}</li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button type="button" size="sm" onClick={copyKey} className="flex-1 gap-1.5 rounded-xl">
              <Copy aria-hidden="true" className="size-3.5" />
              {t("accessKey.copy")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="flex-1 gap-1.5 rounded-xl"
            >
              <Printer aria-hidden="true" className="size-3.5" />
              {t("accessKey.print")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onRotateKey}
              className="gap-1.5 rounded-xl text-xs text-muted-foreground"
            >
              <RefreshCw aria-hidden="true" className="size-3.5" />
              {t("accessKey.rotate")}
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-brand-accent/35 bg-warning-soft/70 p-3.5 text-xs leading-relaxed text-warning">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>{t("accessKey.guardrail")}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
