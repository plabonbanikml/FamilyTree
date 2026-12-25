"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { LockKeyhole, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEMO_JOIN_CODES } from "@/mocks/familyWorkspaces";
import { updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";
import { useFamilyAccessPanel } from "@/features/family-management/hooks/useFamilyAccessPanel";

export function FamilyAccessPanel({
  state,
  space,
  onAction,
  showSwitcher = true,
  sessionUserId = null,
  sessionUserName = "",
  onReloadSpaces = null,
}) {
  const t = useTranslations("FamilyWorkspace");
  const locale = useLocale();
  const format = useFormatter();

  const {
    name,
    setName,
    code,
    setCode,
    leaveConfirm,
    setLeaveConfirm,
    saving,
    incomingInvites,
    isDbMode,
    available,
    requests,
    canLeave,
    transition,
    handleCreateFamily,
    handleJoinByCode,
    handleActivateMembership,
    handleLeaveSpace,
  } = useFamilyAccessPanel({
    state,
    space,
    locale,
    onAction,
    sessionUserId,
    sessionUserName,
    onReloadSpaces,
  });

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <LockKeyhole aria-hidden="true" className="size-5 text-primary" />
          <h2 className="text-section font-semibold">{t("spaces")}</h2>
        </div>
        <p className="text-caption text-muted-foreground">{t(isDbMode ? "privacyScopeDb" : "privacyScope")}</p>
        {showSwitcher && available.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="family-space">{t("switchSpace")}</Label>
            <Select value={space?.id || ""} onValueChange={(id) => onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })))}>
              <SelectTrigger id="family-space" className="w-full"><SelectValue placeholder={t("chooseSpace")} /></SelectTrigger>
              <SelectContent>
                {available.map((item) => (
                  <SelectItem key={item.id} value={item.id}><span lang={item.lang}>{item.name}</span></SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {state.onboarding === "skipped" && !available.length && (
          <p role="status" className="rounded-md bg-secondary-surface p-3 text-caption">{t("skipped")}</p>
        )}
        <details open={state.onboarding === "new" && !available.length} className="rounded-lg border p-4">
          <summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-ring">{t("setup")}</summary>
          <div className="mt-3 grid grid-cols-1 gap-5">
            <form className="space-y-3" onSubmit={handleCreateFamily}>
              <Label htmlFor="new-family-name">{t("familyName")}</Label>
              <Input id="new-family-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
              <Button type="submit" disabled={saving || !name.trim()} className="w-full whitespace-nowrap">
                <UsersRound aria-hidden="true" className="size-4 shrink-0" />
                {t("createFamily")}
              </Button>
            </form>
            <form className="space-y-3" onSubmit={handleJoinByCode}>
              <Label htmlFor="family-join-code">{t("joinCode")}</Label>
              <Input id="family-join-code" required inputMode="numeric" maxLength={24} autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} />
              <Button type="submit" variant="outline" disabled={saving || !code.trim()} className="w-full whitespace-nowrap">
                {t("requestJoin")}
              </Button>
            </form>
          </div>
          {!isDbMode && (
            <Button className="mt-4" variant="ghost" onClick={() => onAction(() => updateWorkspace((current) => ({ ...current, onboarding: "skipped" })))}>
              {t("skip")}
            </Button>
          )}
          {!isDbMode && (
            <details className="mt-3 text-caption">
              <summary className="cursor-pointer py-3">{t("sampleCodes")}</summary>
              <p>{t("sampleCodesNote")}</p>
              {DEMO_JOIN_CODES.map((value) => (
                <code key={value} className="my-2 block break-all rounded bg-secondary-surface p-2" lang="en">{value}</code>
              ))}
            </details>
          )}
        </details>
        {isDbMode && incomingInvites.length > 0 && (
          <section className="space-y-3" aria-label={t("incomingInvitations")}>
            <h3 className="font-semibold">{t("incomingInvitations")}</h3>
            <p className="text-caption text-muted-foreground">{t("incomingInvitationsNote")}</p>
            {incomingInvites.map((invite) => (
              <div key={invite.id} className="space-y-1 rounded-lg border p-3">
                <p className="text-nav font-medium">
                  <span lang={invite.space?.lang || "en"}>{invite.space?.name || t("unknown")}</span>
                </p>
                <p className="text-caption text-muted-foreground">
                  {t("expires", {
                    date: format.dateTime(new Date(invite.expiresAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })}
                </p>
              </div>
            ))}
          </section>
        )}
        {requests.length > 0 && (
          <section className="space-y-3" aria-label={t("requests")}>
            <h3 className="font-semibold">{t("requests")}</h3>
            {requests.map(({ space: item, member }, index) => (
              <div key={item.id} className="space-y-2 rounded-lg border p-3">
                <p className="text-nav">
                  {member.status === "approved" || isDbMode
                    ? <span lang={item.lang}>{item.name || t("requestNumber", { number: format.number(index + 1) })}</span>
                    : t("requestNumber", { number: format.number(index + 1) })}
                </p>
                <p className="text-caption">{t(`status.${member.status}`)}</p>
                {isDbMode ? (
                  member.status === "approved" && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" disabled={saving} onClick={() => handleActivateMembership(item.id)}>
                        {t("consentJoin")}
                      </Button>
                    </div>
                  )
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {member.status === "pending" && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => transition(item.id, "approved")}>{t("simulateAdminApprove")}</Button>
                        <Button size="sm" variant="ghost" onClick={() => transition(item.id, "declined")}>{t("decline")}</Button>
                      </>
                    )}
                    {member.status === "approved" && (
                      <>
                        <Button size="sm" onClick={() => transition(item.id, "active")}>{t("consentJoin")}</Button>
                        <Button size="sm" variant="ghost" onClick={() => transition(item.id, "declined")}>{t("decline")}</Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
        {canLeave && (
          <div className="space-y-2 border-t pt-3">
            {leaveConfirm ? (
              <>
                <p className="text-caption">{t("leaveWarning")}</p>
                <div className="flex gap-2">
                  <Button variant="outline" disabled={saving} onClick={() => setLeaveConfirm(false)}>{t("cancel")}</Button>
                  <Button variant="destructive" disabled={saving} onClick={handleLeaveSpace}>{t("confirmLeave")}</Button>
                </div>
              </>
            ) : (
              <Button variant="outline" disabled={saving} onClick={() => setLeaveConfirm(true)}>{t("leave")}</Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
