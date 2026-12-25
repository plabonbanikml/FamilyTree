"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";
import { changeMembership, requestMembership } from "@/features/family-management/domain/workspace";
import { useFamilyInvitations } from "@/features/family-management/hooks/useFamilyInvitations";

export function FamilyInvitationPanel({ space, onAction, sessionUserId, onRefresh }) {
  const t = useTranslations("FamilyWorkspace");
  const familyTree = useTranslations("FamilyTree");
  const format = useFormatter();

  const {
    canShowPanel,
    target,
    setTarget,
    transferTargetId,
    setTransferTargetId,
    transferConfirm,
    setTransferConfirm,
    saving,
    invites,
    memberships,
    generate,
    revoke,
    reviewDbMembership,
    transferOwnership,
  } = useFamilyInvitations({ space, onAction, sessionUserId, onRefresh });

  if (!canShowPanel) return null;

  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <h2 className="text-section font-semibold">{t("invites")}</h2><p className="text-caption text-muted-foreground">{t(space.isDbSpace ? "inviteNoteDb" : "inviteNote")}</p>
    <div className="space-y-2">
      <Label htmlFor="invite-target">{t(space.isDbSpace ? "recipientAccountId" : "recipient")}</Label>
      {space.isDbSpace ? (
        <Input id="invite-target" value={target} onChange={(event) => setTarget(event.target.value)} autoComplete="off" />
      ) : (
        <Select value={target} onValueChange={setTarget}>
          <SelectTrigger id="invite-target" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {INVITATION_DIRECTORY.map((person) => (
              <SelectItem key={person.uid} value={person.uid}><span lang="en">{person.name}</span></SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
    <Button onClick={generate} disabled={saving || !target.trim()}>{t("generateInvite")}</Button>
    {space.legacyInvitations?.length > 0 && <details className="rounded-lg border p-3"><summary className="cursor-pointer py-2 font-medium">{t("previousInvitations", { count: format.number(space.legacyInvitations.length) })}</summary><p className="mt-2 text-caption text-muted-foreground">{t("previousInvitationsNote")}</p><ul className="mt-3 space-y-2">{space.legacyInvitations.map((invite) => <li key={invite.id} className="rounded-md bg-secondary-surface p-3 text-caption"><p lang={/[\u0980-\u09ff]/.test(invite.name) ? "bn" : "en"} className="font-medium">{invite.name || invite.uid || t("unknown")}</p>{invite.uid && <p lang="en" className="text-muted-foreground">{invite.uid}</p>}<p>{t(`status.${invite.status}`)} · {familyTree.has(`relationships.${invite.relationship}`) ? familyTree(`relationships.${invite.relationship}`) : familyTree("relationships.other")}</p></li>)}</ul></details>}
    {invites.map((invite) => <article key={invite.id} className="space-y-2 rounded-lg border p-3">
      <p lang="en" className="text-caption">{space.isDbSpace ? invite.targetAccountId : INVITATION_DIRECTORY.find((person) => person.uid === invite.targetAccountId)?.name || invite.targetAccountId}</p>
      {invite.status === "open" && invite.code && <code lang="en" className="block break-all font-semibold">{invite.code.match(/.{1,4}/g)?.join(" ")}</code>}
      <p className="text-caption">{t(`status.${invite.status}`)} · {t("expires", { date: format.dateTime(new Date(invite.expiresAt), { dateStyle: "medium", timeStyle: "short" }) })}</p>
      {invite.status === "open" && <div className="flex flex-wrap gap-2">{!space.isDbSpace && <Button variant="outline" size="sm" onClick={() => onAction(() => updateWorkspace((state) => requestMembership(state, invite.code, invite.targetAccountId, Date.now())))}>{t("simulateRedeem")}</Button>}<Button size="sm" variant="ghost" disabled={saving} onClick={() => revoke(invite)}>{t("revoke")}</Button></div>}
    </article>)}
    {memberships.map((member) => (
      <article key={member.accountId} className="space-y-2 rounded-lg border p-3">
        {space.isDbSpace ? (
          <>
            {member.name && <p lang={/[\u0980-\u09ff]/.test(member.name) ? "bn" : "en"}>{member.name}</p>}
            <p lang="en" className="break-all text-caption">{member.accountId}</p>
          </>
        ) : (
          <p lang="en">{INVITATION_DIRECTORY.find((person) => person.uid === member.accountId)?.name || member.accountId}</p>
        )}
        <p className="text-caption">{t(`status.${member.status}`)}</p>
        <div className="flex flex-wrap gap-2">
          {space.isDbSpace && member.canReview && member.status === "pending" && (
            <>
              <Button size="sm" disabled={saving} onClick={() => reviewDbMembership(member.accountId, "APPROVED")}>{t("approve")}</Button>
              <Button size="sm" variant="ghost" disabled={saving} onClick={() => reviewDbMembership(member.accountId, "DECLINED")}>{t("decline")}</Button>
            </>
          )}
          {space.isDbSpace && member.canReview && member.status === "active" && (
            <Button size="sm" variant="outline" disabled={saving} onClick={() => reviewDbMembership(member.accountId, "REVOKED")}>{t("revokeAccess")}</Button>
          )}
          {!space.isDbSpace && (member.status === "pending" || member.status === "approved") && (
            <Button size="sm" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, member.status === "pending" ? "approved" : "active", DEMO_ACCOUNT_ID)))}>
              {t(member.status === "pending" ? "simulateAdminApprove" : "simulateRecipientConsent")}
            </Button>
          )}
          {!space.isDbSpace && member.status === "pending" && (
            <Button size="sm" variant="ghost" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, "declined", DEMO_ACCOUNT_ID)))}>{t("decline")}</Button>
          )}
          {!space.isDbSpace && member.status === "active" && (
            <Button size="sm" variant="outline" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, "revoked", DEMO_ACCOUNT_ID)))}>{t("revokeAccess")}</Button>
          )}
        </div>
      </article>
    ))}
    {space.isDbSpace && space.role === "OWNER" && memberships.some((m) => m.status === "active") && (
      <section className="space-y-3 border-t pt-4">
        <h3 className="text-nav font-semibold">{t("transferOwnership")}</h3>
        <p className="text-caption text-muted-foreground">{t("transferOwnershipDesc")}</p>
        <Select value={transferTargetId} onValueChange={(v) => { setTransferTargetId(v); setTransferConfirm(false); }}>
          <SelectTrigger className="w-full"><SelectValue placeholder={t("recipient")} /></SelectTrigger>
          <SelectContent>
            {memberships.filter((m) => m.status === "active").map((member) => (
              <SelectItem key={member.accountId} value={member.accountId}>
                {member.name || member.accountId}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {transferTargetId && (
          transferConfirm ? (
            <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-caption">{t("transferOwnershipConfirm")}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={saving} onClick={() => setTransferConfirm(false)}>{t("cancel")}</Button>
                <Button size="sm" variant="destructive" disabled={saving} onClick={transferOwnership}>{t("transferOwnershipButton")}</Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" disabled={saving} onClick={() => setTransferConfirm(true)}>
              {t("transferOwnershipButton")}
            </Button>
          )
        )}
      </section>
    )}
  </section>;
}
