"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Clock3, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatNumber } from "@/features/memorial/utils";

export function MemorialAuditLogCard({ auditLog = [] }) {
  const t = useTranslations("Memorial");
  const locale = useLocale();

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">
            {t("auditLogTitle")}
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            <Clock3 className="size-3" />
            {formatNumber(auditLog.length, locale)}
          </span>
        </div>
        {!auditLog.length ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {t("auditLogEmpty")}
          </p>
        ) : (
          <ol className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {auditLog.slice(0, 12).map((entry) => (
              <li
                key={entry.id}
                className="rounded-xl border border-border bg-background/60 p-2.5 text-xs"
              >
                <p className="font-semibold text-foreground">
                  {t(entry.actionKey)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {entry.actor} · {entry.date}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

export function MemorialDangerZoneCard({
  spaceId,
  spaceName,
  spaces = [],
  stage,
  isLocked = false,
  onSwitchSpace,
  onDeleteArchive,
}) {
  const t = useTranslations("Memorial");
  const [nextSpaceId, setNextSpaceId] = useState(spaceId || "");

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="grid gap-5 p-5 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <RefreshCw aria-hidden="true" className="size-4 text-primary" />
            {t("consent.switchSpaceTitle")}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t("consent.switchSpaceDesc")}
          </p>
          {spaces.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Select
                value={nextSpaceId || spaceId}
                onValueChange={setNextSpaceId}
              >
                <SelectTrigger className="w-full max-w-[15rem] rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {spaces.map((sp) => (
                    <SelectItem key={sp.id} value={sp.id}>
                      {sp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isLocked || !nextSpaceId || nextSpaceId === spaceId}
                onClick={() => {
                  const target = spaces.find((s) => s.id === nextSpaceId);
                  if (target) onSwitchSpace(target);
                }}
                className="rounded-xl text-xs"
              >
                {t("consent.switchSpaceBtn")}
              </Button>
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {t("consent.singleSpaceNote", { space: spaceName })}
            </p>
          )}
        </div>

        <div className="space-y-2 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <h3 className="flex items-center gap-2 text-sm font-bold text-destructive">
            <Trash2 aria-hidden="true" className="size-4" />
            {t("consent.deleteArchiveTitle")}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t("consent.deleteArchiveDesc")}
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={stage !== "active"}
                className="gap-1.5 rounded-xl text-xs"
              >
                <Trash2 className="size-3.5" />
                {t("consent.deleteArchiveBtn")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("consent.deleteArchiveConfirmTitle")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("consent.deleteArchiveConfirmDesc")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={onDeleteArchive}>
                  {t("consent.deleteArchiveBtn")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {stage !== "active" && (
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <ShieldAlert className="size-3.5" />
              {t("consent.deleteOnlyActiveHint")}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
