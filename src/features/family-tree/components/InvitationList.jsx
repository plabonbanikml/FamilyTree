"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";

const STATUS_STYLE = { pending: "warning", accepted: "success", declined: "danger" };

export function InvitationList({ invitations, onUpdate, notice }) {
  const t = useTranslations("FamilyTree");
  return (
    <Card className="min-w-0 border bg-surface shadow-none">
      <CardContent className="space-y-4">
        <div>
          <h2 className="text-section font-semibold">{t("invitationsTitle")}</h2>
          <p className="mt-2 text-caption text-muted-foreground">{t("invitationsDescription")}</p>
        </div>
        {notice && <p role="status" className="rounded-md bg-success-soft p-3 text-caption text-success">{t("invitationSent")}</p>}
        {invitations.length ? <ul className="space-y-3">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="rounded-md border bg-secondary-surface p-3">
              <p lang="en" className="text-nav font-semibold">{invitation.name}</p>
              <p lang="en" className="text-timestamp text-muted-foreground">{invitation.uid}</p>
              <p className="mt-2 text-caption text-muted-foreground">{t("invitationRelationship", { relationship: t(`relationships.${invitation.relationship}`) })}</p>
              <div className="mt-3"><StatusBadge status={STATUS_STYLE[invitation.status]}>{t(invitation.status)}</StatusBadge></div>
              {invitation.status === "pending" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => onUpdate(invitation.id, "accepted")}>{t("accept")}</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => onUpdate(invitation.id, "declined")}>{t("decline")}</Button>
                </div>
              )}
            </li>
          ))}
        </ul> : <p className="text-caption text-muted-foreground">{t("noInvitations")}</p>}
        <p className="text-timestamp text-muted-foreground">{t("mockStateNote")}</p>
      </CardContent>
    </Card>
  );
}
