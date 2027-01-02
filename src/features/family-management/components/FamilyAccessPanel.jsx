"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Check, LockKeyhole, UsersRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";
import { useFamilyAccessPanel } from "@/features/family-management/hooks/useFamilyAccessPanel";

export function FamilyAccessPanel({
  state,
  space,
  onAction,
  showSwitcher = true,
  sessionPending = false,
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
    leaveConfirm,
    setLeaveConfirm,
    saving,
    incomingInvites,
    isDbMode,
    available,
    canLeave,
    handleCreateFamily,
    handleRespondInvitation,
    handleLeaveSpace,
  } = useFamilyAccessPanel({
    state,
    space,
    locale,
    onAction,
    sessionPending,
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
        <p className="text-caption text-muted-foreground">{t("privacyScopeDb")}</p>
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
        {isDbMode && incomingInvites.length > 0 && (
          <section className="space-y-3" aria-label={t("incomingInvitations")}>
            <h3 className="font-semibold">{t("incomingInvitations")}</h3>
            <p className="text-caption text-muted-foreground">{t("incomingInvitationsNote")}</p>
            {incomingInvites.map((invite) => (
              <article key={invite.id} className="space-y-2 rounded-lg border bg-background p-3">
                <p className="text-nav font-semibold">
                  <span lang={invite.space?.lang || "en"}>{invite.space?.name || t("unknown")}</span>
                </p>
                <p className="text-caption text-muted-foreground">
                  {t("invitedBy", { name: invite.sentBy?.displayName || t("unknown") })}
                </p>
                <p className="text-caption text-muted-foreground">
                  {t("expires", {
                    date: format.dateTime(new Date(invite.expiresAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={() => handleRespondInvitation(invite, "ACCEPT")}
                  >
                    <Check aria-hidden="true" className="size-4" />
                    {t("acceptInvite")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => handleRespondInvitation(invite, "DECLINE")}
                  >
                    <X aria-hidden="true" className="size-4" />
                    {t("declineInvite")}
                  </Button>
                </div>
              </article>
            ))}
          </section>
        )}
        <details open={!available.length} className="rounded-lg border p-4">
          <summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-ring">{t("setup")}</summary>
          <form className="mt-3 space-y-3" onSubmit={handleCreateFamily}>
            <Label htmlFor="new-family-name">{t("familyName")}</Label>
            <Input id="new-family-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
            <Button type="submit" disabled={saving || sessionPending || !name.trim()} className="w-full whitespace-nowrap">
              <UsersRound aria-hidden="true" className="size-4 shrink-0" />
              {t("createFamily")}
            </Button>
          </form>
        </details>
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
