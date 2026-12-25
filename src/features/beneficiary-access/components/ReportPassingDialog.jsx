"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, FileCheck2, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { REPORT_EXPIRY_DAYS } from "@/features/beneficiary-access/hooks/useBeneficiaryAccess";

export function ReportPassingDialog({
  open,
  onOpenChange,
  members,
  effectiveReporterId,
  onReporterChange,
  reportEvidence,
  reportError,
  onEvidenceSelect,
  onSubmit,
}) {
  const t = useTranslations("BeneficiaryAccess");
  const vaultT = useTranslations("DeathVault");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <FileCheck2 aria-hidden="true" className="size-5 text-brand-accent-foreground" />
            {t("reportDialog.title")}
          </DialogTitle>
          <DialogDescription>{t("reportDialog.desc")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {vaultT("reporter")}
            </Label>
            <Select value={effectiveReporterId} onValueChange={onReporterChange}>
              <SelectTrigger className="w-full rounded-xl">
                <SelectValue placeholder={vaultT("simTab.selectReporter")} />
              </SelectTrigger>
              <SelectContent>
                {members.map((person) => (
                  <SelectItem key={person.id} value={person.id}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {vaultT("evidence")}
            </Label>
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary-surface/50 px-3 text-xs text-foreground transition-colors hover:border-primary/50">
              <Paperclip aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span className="truncate">
                {reportEvidence
                  ? reportEvidence.name
                  : vaultT("simTab.attachEvidenceBtn")}
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                className="sr-only"
                onChange={onEvidenceSelect}
              />
            </label>
            {reportError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                <AlertCircle className="size-3.5 shrink-0" />
                {reportError}
              </p>
            )}
          </div>

          <p className="rounded-xl bg-warning-soft/75 p-3 text-[11px] leading-relaxed text-warning">
            {vaultT("simTab.expiryNote", { days: REPORT_EXPIRY_DAYS })}
          </p>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              {vaultT("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={!effectiveReporterId}
              className="gap-1.5 rounded-xl"
            >
              <FileCheck2 className="size-4" />
              {t("reportDialog.submitBtn")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
