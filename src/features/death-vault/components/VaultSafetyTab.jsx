"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  HeartPulse,
  KeyRound,
  LockKeyhole,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getProtocolStage, isHeartbeatOverdue, maskAccessKey } from "@/features/death-vault/utils";
import { VaultProtocolTimeline } from "@/features/death-vault/components/VaultProtocolTimeline";
import { VaultDangerAndAuditSection } from "@/features/death-vault/components/VaultDangerAndAuditSection";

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
  const overdue = isHeartbeatOverdue(state);

  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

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
      <VaultProtocolTimeline stage={stage} coolingDays={state.coolingDays} />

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

        {/* Cooling-Off + Q9 Require Access Key + Freeze */}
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

      <VaultDangerAndAuditSection
        state={state}
        stage={stage}
        spaces={spaces}
        onSwitchSpace={onSwitchSpace}
        onDeleteVault={onDeleteVault}
      />
    </div>
  );
}
