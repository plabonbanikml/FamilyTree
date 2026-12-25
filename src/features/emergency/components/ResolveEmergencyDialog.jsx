"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ResolveEmergencyDialog({
  open,
  onOpenChange,
  outstandingCount,
  summary,
  onSummaryChange,
  busy,
  onConfirm,
}) {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("resolveEmergency")}</DialogTitle>
          <DialogDescription>
            {t("outstandingDutyWarning", {
              count: format.number(outstandingCount),
            })}
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={summary}
          onChange={(e) => onSummaryChange(e.target.value)}
          placeholder={t("resolutionSummary")}
          aria-label={t("resolutionSummary")}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("keepActive")}
          </Button>
          <Button type="button" disabled={busy} onClick={onConfirm}>
            {t("confirm")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
