"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { downloadCorruptWorkspace, resetCorruptWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";

export function FamilyStorageRecovery({ onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return <Card className="border-warning"><CardContent className="space-y-4">
    <h2 className="text-section font-semibold">{t("recoveryTitle")}</h2>
    <p className="text-nav text-muted-foreground">{t("recoveryDescription")}</p>
    <Button type="button" variant="outline" onClick={() => { if (onAction(downloadCorruptWorkspace)) setBackupDownloaded(true); }}>{t("downloadBackup")}</Button>
    {backupDownloaded && <p role="status" className="text-caption text-success">{t("backupReady")}</p>}
    {backupDownloaded && (confirmReset ? <div className="space-y-3 rounded-lg border border-warning bg-warning-soft p-3"><p className="text-caption text-warning">{t("resetWarning")}</p><div className="flex flex-wrap gap-2"><Button type="button" variant="destructive" onClick={() => onAction(resetCorruptWorkspace)}>{t("confirmReset")}</Button><Button type="button" variant="outline" onClick={() => setConfirmReset(false)}>{t("cancel")}</Button></div></div> : <Button type="button" variant="outline" onClick={() => setConfirmReset(true)}>{t("resetDemo")}</Button>)}
  </CardContent></Card>;
}
