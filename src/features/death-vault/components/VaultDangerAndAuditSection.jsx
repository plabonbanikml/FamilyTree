"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Clock3, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export function VaultDangerAndAuditSection({
  state,
  stage,
  spaces = [],
  onSwitchSpace,
  onDeleteVault,
}) {
  const t = useTranslations("DeathVault");
  const [nextSpaceId, setNextSpaceId] = useState(state.spaceId || "");

  return (
    <>
      {/* Q20: Space Linking & Danger Zone */}
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="grid gap-5 p-5 md:grid-cols-2">
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <RefreshCw aria-hidden="true" className="size-4 text-primary" />
              {t("safetyTab.switchSpaceTitle")}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("safetyTab.switchSpaceDesc")}
            </p>
            {spaces.length > 1 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Select value={nextSpaceId || state.spaceId} onValueChange={setNextSpaceId}>
                  <SelectTrigger className="w-full max-w-[16rem] rounded-xl">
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
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!nextSpaceId || nextSpaceId === state.spaceId}
                      className="rounded-xl text-xs"
                    >
                      {t("safetyTab.switchSpaceBtn")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("safetyTab.switchSpaceConfirmTitle")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("safetyTab.switchSpaceConfirmDesc")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          const target = spaces.find((sp) => sp.id === nextSpaceId);
                          if (target) onSwitchSpace(target);
                        }}
                      >
                        {t("safetyTab.switchSpaceBtn")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {t("safetyTab.singleSpaceNote", { space: state.spaceName })}
              </p>
            )}
          </div>

          <div className="space-y-2.5 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <h3 className="flex items-center gap-2 text-sm font-bold text-destructive">
              <Trash2 aria-hidden="true" className="size-4" />
              {t("safetyTab.deleteVaultTitle")}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("safetyTab.deleteVaultDesc")}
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
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  {t("safetyTab.deleteVaultBtn")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("safetyTab.deleteVaultConfirmTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("safetyTab.deleteVaultConfirmDesc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDeleteVault}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive-hover"
                  >
                    {t("safetyTab.deleteVaultBtn")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {stage !== "active" && (
              <p className="text-[11px] text-muted-foreground">{t("safetyTab.deleteOnlyActiveHint")}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Live Security & Activity Log (visible outside Dry-Run tab) */}
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t("safetyTab.auditLogTitle")}</h3>
              <p className="text-xs text-muted-foreground">{t("safetyTab.auditLogSubtitle")}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3" />
              {state.protocol?.auditLog?.length || 0}
            </span>
          </div>

          {!state.protocol?.auditLog?.length ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
              {t("safetyTab.auditLogEmpty")}
            </p>
          ) : (
            <ol className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {state.protocol.auditLog.slice(0, 12).map((entry) => (
                <li key={entry.id} className="rounded-xl border border-border bg-background/60 p-3 text-xs">
                  <p className="font-semibold text-foreground">{t(entry.actionKey)}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {entry.actor} · {entry.date}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </>
  );
}
