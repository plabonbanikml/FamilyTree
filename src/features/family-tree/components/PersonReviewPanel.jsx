"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateActiveSpace, requestClaim, reviewClaim } from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";

async function readApiResponse(response) {
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || "generic");
  return result;
}

async function fetchPendingClaims(spaceId) {
  const claims = await readApiResponse(await fetch(`/api/family-spaces/${spaceId}/claims`, { cache: "no-store" }));
  if (!Array.isArray(claims)) throw new Error("generic");
  return claims;
}

function normalizeClaim(claim, sessionUserId) {
  return {
    ...claim,
    accountId: claim.accountId || claim.userId || sessionUserId || null,
    status: String(claim.status || "").toLowerCase(),
  };
}

export function PersonReviewPanel({ space, onAction, onRefresh, sessionUserId = null, sessionUserName = null }) {
  const t = useTranslations("FamilyWorkspace");
  const format = useFormatter();
  const [personId, setPersonId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const onActionRef = useRef(onAction);
  const claimsLoadRef = useRef(0);
  const [serverClaims, setServerClaims] = useState({ spaceId: null, claims: [] });
  const canReviewDb = space.isDbSpace && ["OWNER", "ADMIN"].includes(space.role);

  useEffect(() => { onActionRef.current = onAction; }, [onAction]);
  useEffect(() => {
    const requestId = ++claimsLoadRef.current;
    if (!canReviewDb) return;
    let active = true;
    fetchPendingClaims(space.id)
      .then((claims) => { if (active && requestId === claimsLoadRef.current) setServerClaims({ spaceId: space.id, claims }); })
      .catch((error) => { if (active && requestId === claimsLoadRef.current) onActionRef.current(() => { throw error; }); });
    return () => { active = false; };
  }, [canReviewDb, space.id]);

  const personName = (id) => space.persons.find((person) => person.id === id)?.name || t("unknown");
  const accountName = (id) => {
    if (space.isDbSpace) return id === sessionUserId ? sessionUserName || t("unknown") : t("unknown");
    if (id === DEMO_ACCOUNT_ID) return t("demoAccount");
    return space.persons.find((person) => person.accountId === id)?.name || t("unknown");
  };
  const drafts = space.persons.filter((person) => person.draft);
  const claimAccounts = space.isDbSpace
    ? (sessionUserId && !space.myLinkedPersonId ? [{ accountId: sessionUserId, status: "active" }] : [])
    : space.memberships.filter((member) => member.status === "active" && !space.persons.some((person) => person.accountId === member.accountId));
  const claims = space.isDbSpace
    ? [...new Map([
        ...space.claims,
        ...(canReviewDb && serverClaims.spaceId === space.id ? serverClaims.claims : []),
      ].filter((claim) => claim && typeof claim.id === "string")
        .map((claim) => {
          const normalized = normalizeClaim(claim, sessionUserId);
          return [normalized.id, normalized];
        })).values()]
    : space.claims;

  async function runDbAction(url, options, reloadClaims = false) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await readApiResponse(await fetch(url, options));
      await onRefresh?.();
      if (reloadClaims && canReviewDb) {
        const requestId = ++claimsLoadRef.current;
        const claims = await fetchPendingClaims(space.id);
        if (requestId === claimsLoadRef.current) setServerClaims({ spaceId: space.id, claims });
      }
    } catch (error) {
      onAction(() => { throw error; });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function publishDraft(person) {
    if (space.isDbSpace) {
      return runDbAction(`/api/family-spaces/${space.id}/people/${person.id}/publish`, { method: "POST" });
    }
    return onAction(() => updateActiveSpace(space.id, "draftPublished", (current) => ({
      ...current,
      persons: current.persons.map((item) => item.id === person.id ? { ...item, draft: false, revision: item.revision + 1 } : item),
    })));
  }

  function requestConnection(event) {
    event.preventDefault();
    if (space.isDbSpace) {
      if (!personId || !accountId) return;
      return runDbAction(`/api/family-spaces/${space.id}/people/${personId}/claims`, { method: "POST" }, true);
    }
    return onAction(() => updateActiveSpace(space.id, "claimRequested", (current) =>
      requestClaim(current, { id: crypto.randomUUID(), personId, accountId })));
  }

  function reviewConnection(claim, decision) {
    if (space.isDbSpace) {
      return runDbAction(`/api/family-spaces/${space.id}/claims/${claim.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      }, true);
    }
    return onAction(() => updateActiveSpace(space.id, "claimReviewed", (current) =>
      reviewClaim(current, claim.id, decision)));
  }

  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <h2 className="text-section font-semibold">{t("personReviews")}</h2><p className="text-caption text-muted-foreground">{t("draftHint")}</p>
    {drafts.map((person) => <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><span lang={person.lang}>{person.name}</span><Button variant="outline" size="sm" disabled={saving || (space.isDbSpace && !canReviewDb)} onClick={() => publishDraft(person)}>{t("simulatePublish")}</Button></div>)}
    <details><summary className="cursor-pointer py-3 font-medium">{t("claimTitle")}</summary><p className="mb-3 text-caption text-muted-foreground">{t("claimHint")}</p>
      <form className="grid gap-3 md:grid-cols-2" onSubmit={requestConnection}>
        <div className="space-y-2"><Label htmlFor="claim-person">{t("choosePerson")}</Label><Select value={personId} onValueChange={setPersonId}><SelectTrigger id="claim-person" className="w-full"><SelectValue placeholder={t("choosePerson")} /></SelectTrigger><SelectContent>{space.persons.filter((person) => !person.draft && !person.accountId).map((person) => <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span></SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="claim-account">{t("activeAccount")}</Label><Select value={accountId} onValueChange={setAccountId}><SelectTrigger id="claim-account" className="w-full"><SelectValue placeholder={t("activeAccount")} /></SelectTrigger><SelectContent>{claimAccounts.map((member) => <SelectItem key={member.accountId} value={member.accountId}>{accountName(member.accountId)}</SelectItem>)}</SelectContent></Select></div>
        <Button disabled={saving || !personId || !accountId} type="submit">{t("requestClaim")}</Button>
      </form>
      <div className="mt-4 space-y-2">{claims.map((claim) => <div key={claim.id} className="space-y-2 rounded-lg border p-3"><p className="text-caption"><bdi>{personName(claim.personId)}</bdi> — <bdi>{accountName(claim.accountId)}</bdi> · {t(`status.${claim.status}`)}</p>{claim.status === "pending" && (!space.isDbSpace || (canReviewDb && claim.accountId !== sessionUserId)) && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={saving} onClick={() => reviewConnection(claim, "confirmed")}>{t("simulateClaimConsent")}</Button><Button variant="ghost" size="sm" disabled={saving} onClick={() => reviewConnection(claim, "declined")}>{t("decline")}</Button></div>}</div>)}</div>
    </details>
    <details><summary className="cursor-pointer py-3 font-medium">{t("history")}</summary><p className="text-caption text-muted-foreground">{t("historyHint")}</p><ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">{space.audit.slice().reverse().map((entry) => <li key={entry.id} className="border-b py-2 text-caption"><span>{t(`events.${entry.action}`)}</span><time className="ml-2 text-muted-foreground" dateTime={entry.time}>{format.dateTime(new Date(entry.time), { dateStyle: "short", timeStyle: "short" })}</time></li>)}</ul></details>
  </section>;
}
