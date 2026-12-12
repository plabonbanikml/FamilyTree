"use client";

import { useTranslations } from "next-intl";
import { Copy, KeyRound, Printer, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AccessKeyDialog({ open, onOpenChange, accessKey, vaultTitle, onRotateKey }) {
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
      <DialogContent className="max-w-lg rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <KeyRound aria-hidden="true" className="size-4" />
            </span>
            {t("accessKey.title")}
          </DialogTitle>
          <DialogDescription>{t("accessKey.subtitle")}</DialogDescription>
        </DialogHeader>

        {/* Printable Heirloom Key Card */}
        <div className="space-y-4 rounded-2xl border-2 border-dashed border-amber-500/40 bg-gradient-to-br from-[#FAF7F2] via-white to-primary-soft/35 p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{vaultTitle}</span>
            <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {t("accessKey.kitBadge")}
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-white px-4 py-3.5 text-center shadow-2xs">
            <p className="font-mono text-base font-bold tracking-[0.14em] text-primary sm:text-lg">
              {accessKey}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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

        {/* Security Guardrail Note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-200">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <p>{t("accessKey.guardrail")}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
