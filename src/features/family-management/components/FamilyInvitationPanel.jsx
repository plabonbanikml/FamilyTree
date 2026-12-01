"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { makeInviteCode, updateActiveSpace, updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";
import { changeMembership, requestMembership } from "@/features/family-management/domain/workspace";

export function FamilyInvitationPanel({ space, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const familyTree = useTranslations("FamilyTree");
  const format = useFormatter();
  const [target, setTarget] = useState(INVITATION_DIRECTORY[0].uid);
  if (space.ownerId !== DEMO_ACCOUNT_ID) return null;
  function generate() {
    onAction(() => updateWorkspace((state) => {
      let code = makeInviteCode();
      while (state.spaces.some((item) => item.invites.some((invite) => invite.code === code))) code = makeInviteCode();
      return { ...state, spaces: state.spaces.map((item) => item.id !== space.id ? item : { ...item, invites: [...item.invites, { id: crypto.randomUUID(), code, targetAccountId: target, status: "open", expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() }] }) };
    }));
  }
  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <h2 className="text-section font-semibold">{t("invites")}</h2><p className="text-caption text-muted-foreground">{t("inviteNote")}</p>
    <div className="space-y-2"><Label htmlFor="invite-target">{t("recipient")}</Label><Select value={target} onValueChange={setTarget}><SelectTrigger id="invite-target" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{INVITATION_DIRECTORY.map((person) => <SelectItem key={person.uid} value={person.uid}><span lang="en">{person.name}</span></SelectItem>)}</SelectContent></Select></div>
    <Button onClick={generate}>{t("generateInvite")}</Button>
    {space.legacyInvitations?.length > 0 && <details className="rounded-lg border p-3"><summary className="cursor-pointer py-2 font-medium">{t("previousInvitations", { count: format.number(space.legacyInvitations.length) })}</summary><p className="mt-2 text-caption text-muted-foreground">{t("previousInvitationsNote")}</p><ul className="mt-3 space-y-2">{space.legacyInvitations.map((invite) => <li key={invite.id} className="rounded-md bg-secondary-surface p-3 text-caption"><p lang={/[\u0980-\u09ff]/.test(invite.name) ? "bn" : "en"} className="font-medium">{invite.name || invite.uid || t("unknown")}</p>{invite.uid && <p lang="en" className="text-muted-foreground">{invite.uid}</p>}<p>{t(`status.${invite.status}`)} · {familyTree.has(`relationships.${invite.relationship}`) ? familyTree(`relationships.${invite.relationship}`) : familyTree("relationships.other")}</p></li>)}</ul></details>}
    {space.invites.filter((invite) => !invite.sample).map((invite) => <article key={invite.id} className="space-y-2 rounded-lg border p-3">
      <p lang="en" className="text-caption">{INVITATION_DIRECTORY.find((person) => person.uid === invite.targetAccountId)?.name || invite.targetAccountId}</p>
      {invite.status === "open" && <code lang="en" className="block break-all font-semibold">{invite.code.match(/.{1,4}/g)?.join(" ")}</code>}
      <p className="text-caption">{t(`status.${invite.status}`)} · {t("expires", { date: format.dateTime(new Date(invite.expiresAt), { dateStyle: "medium", timeStyle: "short" }) })}</p>
      {invite.status === "open" && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => onAction(() => updateWorkspace((state) => requestMembership(state, invite.code, invite.targetAccountId, Date.now())))}>{t("simulateRedeem")}</Button><Button size="sm" variant="ghost" onClick={() => onAction(() => updateActiveSpace(space.id, "inviteRevoked", (current) => ({ ...current, invites: current.invites.map((item) => item.id === invite.id ? { ...item, status: "revoked" } : item) })))}>{t("revoke")}</Button></div>}
    </article>)}
    {space.memberships.filter((member) => member.accountId !== DEMO_ACCOUNT_ID).map((member) => <article key={member.accountId} className="space-y-2 rounded-lg border p-3"><p lang="en">{INVITATION_DIRECTORY.find((person) => person.uid === member.accountId)?.name || member.accountId}</p><p className="text-caption">{t(`status.${member.status}`)}</p><div className="flex flex-wrap gap-2">{(member.status === "pending" || member.status === "approved") && <Button size="sm" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, member.status === "pending" ? "approved" : "active", DEMO_ACCOUNT_ID)))}>{t(member.status === "pending" ? "simulateAdminApprove" : "simulateRecipientConsent")}</Button>}{member.status === "pending" && <Button size="sm" variant="ghost" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, "declined", DEMO_ACCOUNT_ID)))}>{t("decline")}</Button>}{member.status === "active" && <Button size="sm" variant="outline" onClick={() => onAction(() => updateWorkspace((state) => changeMembership(state, space.id, member.accountId, "revoked", DEMO_ACCOUNT_ID)))}>{t("revokeAccess")}</Button>}</div></article>)}
  </section>;
}
