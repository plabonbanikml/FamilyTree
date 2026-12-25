"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { LockKeyhole, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEMO_ACCOUNT_ID, DEMO_JOIN_CODES, DEMO_PERSON } from "@/mocks/familyWorkspaces";
import { activeSpaces, changeMembership, createSpace, requestMembership } from "@/features/family-management/domain/workspace";
import { updateWorkspace } from "@/features/family-management/hooks/useFamilyWorkspace";

async function readApiJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "generic");
  if (data === null) throw new Error("generic");
  return data;
}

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
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dbMemberships, setDbMemberships] = useState([]);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const membershipsLoadRef = useRef(0);

  const isDbMode = Boolean(sessionUserId);
  const isDbSpace = Boolean(space?.isDbSpace);

  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  useEffect(() => {
    if (!isDbMode) {
      setDbMemberships([]);
      setIncomingInvites([]);
      return undefined;
    }
    const controller = new AbortController();
    const request = ++membershipsLoadRef.current;
    Promise.all([
      fetch("/api/family-memberships", { cache: "no-store", signal: controller.signal }).then(readApiJson),
      fetch("/api/family-invitations", { cache: "no-store", signal: controller.signal })
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ])
      .then(([list, invites]) => {
        if (controller.signal.aborted || request !== membershipsLoadRef.current) return;
        if (Array.isArray(list)) setDbMemberships(list);
        if (Array.isArray(invites)) setIncomingInvites(invites);
      })
      .catch((error) => {
        if (!controller.signal.aborted && request === membershipsLoadRef.current) {
          onActionRef.current(() => { throw error; });
        }
      });
    return () => { controller.abort(); };
  }, [isDbMode]);

  async function reloadMemberships() {
    if (!isDbMode) return;
    const request = ++membershipsLoadRef.current;
    const [list, invites] = await Promise.all([
      fetch("/api/family-memberships", { cache: "no-store" }).then(readApiJson),
      fetch("/api/family-invitations", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ]);
    if (request === membershipsLoadRef.current) {
      if (Array.isArray(list)) setDbMemberships(list);
      if (Array.isArray(invites)) setIncomingInvites(invites);
    }
  }

  async function runDbAction(action) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await action();
      return true;
    } catch (error) {
      onAction(() => { throw error; });
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const available = activeSpaces(state, DEMO_ACCOUNT_ID);
  const requests = isDbMode
    ? dbMemberships
        .filter((member) => String(member.status || "").toLowerCase() !== "active")
        .map((member) => ({
          space: { id: member.spaceId, name: member.space?.name || "", lang: member.space?.lang || "en" },
          member: { status: String(member.status || "unknown").toLowerCase() },
        }))
    : state.spaces.flatMap((item) =>
        item.memberships
          .filter((member) => member.accountId === DEMO_ACCOUNT_ID && member.status !== "active")
          .map((member) => ({ space: item, member })),
      );
  const transition = (spaceId, status) => onAction(() => updateWorkspace((current) => changeMembership(current, spaceId, DEMO_ACCOUNT_ID, status)));

  async function handleCreateFamily(event) {
    event.preventDefault();
    if (!isDbMode) {
      if (onAction(() => updateWorkspace((current) => createSpace(current, { id: crypto.randomUUID(), name, lang: locale, accountId: DEMO_ACCOUNT_ID, person: DEMO_PERSON })))) {
        setName("");
      }
      return;
    }
    await runDbAction(async () => {
      const created = await readApiJson(await fetch("/api/family-spaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          selfName: (sessionUserName || "Family Owner").trim(),
          lang: /[\u0980-\u09ff]/.test(name) ? "bn" : locale,
        }),
      }));
      if (typeof created?.id !== "string") throw new Error("generic");
      setName("");
      await onReloadSpaces?.(created.id);
    });
  }

  async function handleJoinByCode(event) {
    event.preventDefault();
    if (!isDbMode) {
      if (onAction(() => updateWorkspace((current) => requestMembership(current, code, DEMO_ACCOUNT_ID, Date.now())))) {
        setCode("");
      }
      return;
    }
    await runDbAction(async () => {
      await readApiJson(await fetch("/api/family-invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      }));
      setCode("");
      await reloadMemberships();
      await onReloadSpaces?.();
    });
  }

  async function handleActivateMembership(spaceId) {
    await runDbAction(async () => {
      await readApiJson(await fetch(`/api/family-spaces/${spaceId}/membership/activate`, { method: "POST" }));
      await reloadMemberships();
      await onReloadSpaces?.(spaceId);
    });
  }

  async function handleLeaveSpace() {
    if (!isDbSpace) {
      transition(space.id, "left");
      setLeaveConfirm(false);
      return;
    }
    await runDbAction(async () => {
      await readApiJson(await fetch(`/api/family-spaces/${space.id}/membership/leave`, { method: "POST" }));
      setLeaveConfirm(false);
      await reloadMemberships();
      await onReloadSpaces?.();
    });
  }

  const canLeave = Boolean(space && (isDbSpace ? space.role !== "OWNER" : space.ownerId !== DEMO_ACCOUNT_ID));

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
