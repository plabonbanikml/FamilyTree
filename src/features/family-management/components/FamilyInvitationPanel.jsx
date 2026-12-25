"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { makeInviteCode, updateActiveSpace, updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";
import { changeMembership, requestMembership } from "@/features/family-management/domain/workspace";

async function readApiJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data === null) throw new Error("generic");
  return data;
}

async function loadDbInvitations(spaceId, signal) {
  const [invitationResponse, membershipResponse] = await Promise.all([
    fetch(`/api/family-spaces/${spaceId}/invitations`, { cache: "no-store", signal }),
    fetch(`/api/family-spaces/${spaceId}/memberships`, { cache: "no-store", signal }),
  ]);
  const [invitations, memberships] = await Promise.all([
    readApiJson(invitationResponse),
    readApiJson(membershipResponse),
  ]);
  if (!Array.isArray(invitations) || !Array.isArray(memberships)) throw new Error("generic");
  return { invitations, memberships };
}

export function FamilyInvitationPanel({ space, onAction, sessionUserId, onRefresh }) {
  const t = useTranslations("FamilyWorkspace");
  const familyTree = useTranslations("FamilyTree");
  const format = useFormatter();
  const [target, setTarget] = useState(space.isDbSpace ? "" : INVITATION_DIRECTORY[0].uid);
  const [dbInvites, setDbInvites] = useState([]);
  const [dbMemberships, setDbMemberships] = useState([]);
  const [generatedCodes, setGeneratedCodes] = useState({});
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferConfirm, setTransferConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const loadRequest = useRef(0);
  const canReviewDb = space.isDbSpace && ["OWNER", "ADMIN"].includes(space.role);

  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  useEffect(() => {
    if (!canReviewDb) return;
    const controller = new AbortController();
    const request = ++loadRequest.current;
    loadDbInvitations(space.id, controller.signal)
      .then(({ invitations, memberships }) => {
        if (controller.signal.aborted || request !== loadRequest.current) return;
        setDbInvites(invitations);
        setDbMemberships(memberships);
      })
      .catch((error) => {
        if (!controller.signal.aborted && request === loadRequest.current) {
          onActionRef.current(() => { throw error; });
        }
      });
    return () => { controller.abort(); };
  }, [space.id, canReviewDb]);

  if (space.isDbSpace ? !canReviewDb : space.ownerId !== DEMO_ACCOUNT_ID) return null;

  async function reloadDbData() {
    const request = ++loadRequest.current;
    const { invitations, memberships } = await loadDbInvitations(space.id);
    if (request === loadRequest.current) {
      setDbInvites(invitations);
      setDbMemberships(memberships);
    }
  }

  async function generate() {
    if (space.isDbSpace) {
      if (savingRef.current) return;
      savingRef.current = true;
      setSaving(true);
      try {
        const recipientId = target.trim();
        const response = await fetch(`/api/family-spaces/${space.id}/invitations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetUserId: recipientId }),
        });
        const created = await readApiJson(response);
        if (typeof created.id !== "string" || typeof created.code !== "string") throw new Error("generic");
        setGeneratedCodes((current) => ({ ...current, [created.id]: created.code }));
        setDbInvites((current) => [
          { id: created.id, targetUserId: recipientId, status: "OPEN", expiresAt: created.expiresAt },
          ...current.filter((invite) => invite.id !== created.id),
        ]);
        await reloadDbData();
        await onRefresh?.();
      } catch (error) {
        onAction(() => { throw error; });
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
      return;
    }
    onAction(() => updateWorkspace((state) => {
      let code = makeInviteCode();
      while (state.spaces.some((item) => item.invites.some((invite) => invite.code === code))) code = makeInviteCode();
      return { ...state, spaces: state.spaces.map((item) => item.id !== space.id ? item : { ...item, invites: [...item.invites, { id: crypto.randomUUID(), code, targetAccountId: target, status: "open", expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() }] }) };
    }));
  }

  async function revoke(invite) {
    if (!space.isDbSpace) {
      onAction(() => updateActiveSpace(space.id, "inviteRevoked", (current) => ({ ...current, invites: current.invites.map((item) => item.id === invite.id ? { ...item, status: "revoked" } : item) })));
      return;
    }
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/invitations/${invite.id}`, { method: "PATCH" }));
      setDbInvites((current) => current.map((item) => item.id === invite.id ? { ...item, status: "REVOKED" } : item));
      await reloadDbData();
      await onRefresh?.();
    } catch (error) {
      onAction(() => { throw error; });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function reviewDbMembership(userId, decision) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/memberships/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      }));
      await reloadDbData();
      await onRefresh?.();
    } catch (error) {
      onAction(() => { throw error; });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function transferOwnership() {
    if (!space.isDbSpace || space.role !== "OWNER" || !transferTargetId || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiJson(
        await fetch(`/api/family-spaces/${space.id}/ownership`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetUserId: transferTargetId }),
        })
      );
      setTransferConfirm(false);
      setTransferTargetId("");
      await onRefresh?.();
    } catch (error) {
      onAction(() => { throw error; });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const invites = space.isDbSpace
    ? dbInvites.map((invite) => ({
        id: invite.id,
        targetAccountId: invite.targetUserId,
        status: String(invite.status || "unknown").toLowerCase(),
        expiresAt: invite.expiresAt,
        code: generatedCodes[invite.id] || null,
      }))
    : space.invites.filter((invite) => !invite.sample);
  const memberships = space.isDbSpace
    ? dbMemberships
        .filter((member) => member.userId !== space.ownerId && member.userId !== sessionUserId && member.role !== "OWNER")
        .map((member) => ({
          accountId: member.userId,
          name: member.user?.displayName,
          status: String(member.status || "unknown").toLowerCase(),
          canReview: member.role === "MEMBER" || (member.role === "ADMIN" && space.role === "OWNER"),
        }))
    : space.memberships.filter((member) => member.accountId !== DEMO_ACCOUNT_ID);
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
