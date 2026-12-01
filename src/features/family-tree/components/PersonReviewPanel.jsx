"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateActiveSpace, requestClaim, reviewClaim } from "@/features/family-management/client";
import { DEMO_ACCOUNT_ID } from "@/mocks/familyWorkspaces";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";

export function PersonReviewPanel({ space, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const format = useFormatter();
  const [personId, setPersonId] = useState("");
  const [accountId, setAccountId] = useState("");
  const personName = (id) => space.persons.find((person) => person.id === id)?.name || t("unknown");
  const accountName = (id) => id === DEMO_ACCOUNT_ID ? t("demoAccount") : INVITATION_DIRECTORY.find((person) => person.uid === id)?.name || t("unknown");
  const drafts = space.persons.filter((person) => person.draft);
  return <section className="space-y-4 rounded-xl border bg-card p-4">
    <h2 className="text-section font-semibold">{t("personReviews")}</h2><p className="text-caption text-muted-foreground">{t("draftHint")}</p>
    {drafts.map((person) => <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><span lang={person.lang}>{person.name}</span><Button variant="outline" size="sm" onClick={() => onAction(() => updateActiveSpace(space.id, "draftPublished", (current) => ({ ...current, persons: current.persons.map((item) => item.id === person.id ? { ...item, draft: false, revision: item.revision + 1 } : item) })))}>{t("simulatePublish")}</Button></div>)}
    <details><summary className="cursor-pointer py-3 font-medium">{t("claimTitle")}</summary><p className="mb-3 text-caption text-muted-foreground">{t("claimHint")}</p>
      <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); onAction(() => updateActiveSpace(space.id, "claimRequested", (current) => requestClaim(current, { id: crypto.randomUUID(), personId, accountId }))); }}>
        <div className="space-y-2"><Label htmlFor="claim-person">{t("choosePerson")}</Label><Select value={personId} onValueChange={setPersonId}><SelectTrigger id="claim-person" className="w-full"><SelectValue placeholder={t("choosePerson")} /></SelectTrigger><SelectContent>{space.persons.filter((person) => !person.draft && !person.accountId).map((person) => <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span></SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="claim-account">{t("activeAccount")}</Label><Select value={accountId} onValueChange={setAccountId}><SelectTrigger id="claim-account" className="w-full"><SelectValue placeholder={t("activeAccount")} /></SelectTrigger><SelectContent>{space.memberships.filter((member) => member.status === "active" && !space.persons.some((person) => person.accountId === member.accountId)).map((member) => <SelectItem key={member.accountId} value={member.accountId}>{accountName(member.accountId)}</SelectItem>)}</SelectContent></Select></div>
        <Button disabled={!personId || !accountId} type="submit">{t("requestClaim")}</Button>
      </form>
      <div className="mt-4 space-y-2">{space.claims.map((claim) => <div key={claim.id} className="space-y-2 rounded-lg border p-3"><p className="text-caption"><bdi>{personName(claim.personId)}</bdi> — <bdi>{accountName(claim.accountId)}</bdi> · {t(`status.${claim.status}`)}</p>{claim.status === "pending" && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => onAction(() => updateActiveSpace(space.id, "claimReviewed", (current) => reviewClaim(current, claim.id, "confirmed")))}>{t("simulateClaimConsent")}</Button><Button variant="ghost" size="sm" onClick={() => onAction(() => updateActiveSpace(space.id, "claimReviewed", (current) => reviewClaim(current, claim.id, "declined")))}>{t("decline")}</Button></div>}</div>)}</div>
    </details>
    <details><summary className="cursor-pointer py-3 font-medium">{t("history")}</summary><p className="text-caption text-muted-foreground">{t("historyHint")}</p><ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">{space.audit.slice().reverse().map((entry) => <li key={entry.id} className="border-b py-2 text-caption"><span>{t(`events.${entry.action}`)}</span><time className="ml-2 text-muted-foreground" dateTime={entry.time}>{format.dateTime(new Date(entry.time), { dateStyle: "short", timeStyle: "short" })}</time></li>)}</ul></details>
  </section>;
}
