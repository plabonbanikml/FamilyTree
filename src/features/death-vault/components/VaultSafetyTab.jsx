"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  HeartPulse,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
import { getProtocolStage, isHeartbeatOverdue, maskAccessKey } from "@/features/death-vault/utils";

const STAGES = [
  { key: "active", icon: HeartPulse },
  { key: "verifying", icon: Users },
  { key: "cooling", icon: Clock3 },
  { key: "released", icon: ShieldCheck },
];

export function VaultSafetyTab({
  state,
  spaces = [],
  onHeartbeatCheckIn,
  onChangeHeartbeatDays,
  onChangeCoolingDays,
  onToggleRequireAccessKey,
  onSavePin,
  onToggleFreeze,
  onOpenAccessKey,
  onSwitchSpace,
  onDeleteVault,
}) {
  const t = useTranslations("DeathVault");
  const stage = getProtocolStage(state);
  const stageOrder = ["active", "verifying", "cooling", "released"];
  const currentIdx = stage === "frozen" ? 0 : stageOrder.indexOf(stage);
  const overdue = isHeartbeatOverdue(state);

  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [nextSpaceId, setNextSpaceId] = useState(state.spaceId || "");

  function handleSavePin(event) {
    event.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      setPinError(t("onboarding.pinInvalid"));
      return;
    }
    setPinError("");
    onSavePin(cleaned);
    setPinInput("");
  }

  return (
    <div className="space-y-5">
      {/* 4-Stage Visual Release Protocol Timeline (NO Reviewer role) */}
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-section font-semibold text-foreground">{t("safetyTab.timelineTitle")}</h2>
              <p className="mt-0.5 text-caption text-muted-foreground">{t("safetyTab.timelineSubtitle")}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                stage === "frozen"
                  ? "bg-destructive/10 text-destructive"
                  : stage === "released"
                    ? "bg-success-soft text-success"
                    : stage === "cooling" || stage === "verifying"
                      ? "bg-warning-soft text-warning"
                      : "bg-primary-soft text-primary"
              }`}
            >
              {stage === "frozen" && <Snowflake aria-hidden="true" className="size-3.5" />}
              {t(`stages.${stage}.badge`)}
            </span>
          </div>

          <ol className="grid gap-3 md:grid-cols-4">
            {STAGES.map(({ key, icon: Icon }, idx) => {
              const completed = idx < currentIdx;
              const isCurrent = idx === currentIdx && stage !== "frozen";
              return (
                <li
                  key={key}
                  className={`relative rounded-xl border p-3.5 transition-colors ${
                    isCurrent
                      ? "border-primary bg-primary-soft/45 shadow-2xs"
                      : completed
                        ? "border-success/35 bg-success-soft/45"
                        : "border-border bg-background/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex size-8 items-center justify-center rounded-lg ${
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : completed
                            ? "bg-success text-success-foreground"
                            : "bg-secondary-surface text-muted-foreground"
                      }`}
                    >
                      {completed ? <CheckCircle2 className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-foreground">
                    {t(`stages.${key}.title`, { days: state.coolingDays })}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {t(`stages.${key}.desc`, { days: state.coolingDays })}
                  </p>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Heartbeat / Proof of Life Switch (Q10: alert only, never auto-releases) */}
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  overdue ? "bg-warning-soft text-warning" : "bg-success-soft text-success"
                }`}
              >
                <HeartPulse aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground">{t("safetyTab.heartbeatTitle")}</h3>
                <p className="text-xs text-muted-foreground">{t("safetyTab.heartbeatSubtitle")}</p>
              </div>
            </div>

            {overdue && (
              <div className="flex items-start gap-2 rounded-xl border border-brand-accent/40 bg-warning-soft/75 p-3 text-xs text-warning">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p>{t("safetyTab.heartbeatOverdueWarning")}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary-surface/65 p-3.5 text-xs">
              <div>
                <p className="text-muted-foreground">{t("safetyTab.lastCheckIn")}</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {state.lastCheckIn || t("safetyTab.neverCheckedIn")}
                </p>
              </div>
              <Button type="button" size="sm" onClick={onHeartbeatCheckIn} className="gap-1.5 rounded-xl">
                <HeartPulse aria-hidden="true" className="size-3.5" />
                {t("safetyTab.checkInNow")}
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">{t("safetyTab.inactivityWindow")}</Label>
              <Select value={String(state.heartbeatDays)} onValueChange={(val) => onChangeHeartbeatDays(Number(val))}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">{t("safetyTab.daysOption", { days: 30 })}</SelectItem>
                  <SelectItem value="90">{t("safetyTab.daysOption", { days: 90 })}</SelectItem>
                  <SelectItem value="180">{t("safetyTab.daysOption", { days: 180 })}</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                {t("safetyTab.heartbeatExplainer", { days: state.heartbeatDays })}
              </p>
            </div>

            {/* Q16: Optional Vault PIN Lock Management */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LockKeyhole aria-hidden="true" className="size-4 text-primary" />
                  <p className="text-xs font-bold text-foreground">{t("safetyTab.pinTitle")}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    state.pin ? "bg-success-soft text-success" : "bg-secondary-surface text-muted-foreground"
                  }`}
                >
                  {state.pin ? t("safetyTab.pinEnabled") : t("safetyTab.pinDisabled")}
                </span>
              </div>

              <form onSubmit={handleSavePin} className="flex flex-wrap items-center gap-2">
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (pinError) setPinError("");
                  }}
                  placeholder={state.pin ? t("safetyTab.newPinPlaceholder") : t("onboarding.pinPlaceholder")}
                  className="h-9 max-w-[12rem] rounded-xl font-mono tracking-[0.2em]"
                />
                <Button type="submit" size="sm" variant="outline" className="h-9 rounded-xl text-xs">
                  {state.pin ? t("safetyTab.updatePinBtn") : t("safetyTab.enablePinBtn")}
                </Button>
                {state.pin && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => onSavePin(null)}
                    className="h-9 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    {t("safetyTab.disablePinBtn")}
                  </Button>
                )}
              </form>
              {pinError && <p className="text-xs font-medium text-destructive">{pinError}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Cooling-Off + Q9 Require Access Key + Freeze + Q20 Switch Space / Delete Vault */}
        <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-foreground">
                <ShieldAlert aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-foreground">{t("safetyTab.coolingTitle")}</h3>
                <p className="text-xs text-muted-foreground">{t("safetyTab.coolingSubtitle")}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">{t("safetyTab.coolingWindow")}</Label>
              <Select value={String(state.coolingDays)} onValueChange={(val) => onChangeCoolingDays(Number(val))}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">{t("safetyTab.coolingOption", { days: 7 })}</SelectItem>
                  <SelectItem value="14">{t("safetyTab.coolingOption", { days: 14 })}</SelectItem>
                  <SelectItem value="30">{t("safetyTab.coolingOption", { days: 30 })}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Q9: Optional Require Access Key */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-border bg-secondary-surface/50 p-3.5">
              <div className="space-y-0.5">
                <Label htmlFor="safety-require-key" className="text-xs font-semibold text-foreground">
                  {t("onboarding.requireKeyLabel")}
                </Label>
                <p className="text-[11px] text-muted-foreground">{t("onboarding.requireKeyDesc")}</p>
              </div>
              <Switch
                id="safety-require-key"
                checked={Boolean(state.requireAccessKey)}
                onCheckedChange={onToggleRequireAccessKey}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">{t("accessKey.title")}</p>
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                  {maskAccessKey(state.accessKey)}
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={onOpenAccessKey} className="gap-1.5 rounded-xl text-xs">
                <KeyRound aria-hidden="true" className="size-3.5" />
                {t("accessKey.viewKit")}
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">
                  {state.protocol.disputed ? t("releaseFrozen") : t("safetyTab.emergencyBrake")}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{t("safetyNote")}</p>
              </div>
              <Button
                type="button"
                variant={state.protocol.disputed ? "default" : "outline"}
                size="sm"
                onClick={onToggleFreeze}
                className="rounded-xl text-xs"
              >
                {state.protocol.disputed ? t("resolveDispute") : t("dispute")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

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
    </div>
  );
}
