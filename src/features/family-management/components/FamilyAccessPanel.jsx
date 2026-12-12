"use client";

import { useState } from "react";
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

export function FamilyAccessPanel({ state, space, onAction, showSwitcher = true }) {
  const t = useTranslations("FamilyWorkspace");
  const locale = useLocale();
  const format = useFormatter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const available = activeSpaces(state, DEMO_ACCOUNT_ID);
  const requests = state.spaces.flatMap((item) => item.memberships.filter((member) => member.accountId === DEMO_ACCOUNT_ID && member.status !== "active").map((member) => ({ space: item, member })));
  const transition = (spaceId, status) => onAction(() => updateWorkspace((current) => changeMembership(current, spaceId, DEMO_ACCOUNT_ID, status)));

  return <Card><CardContent className="space-y-5">
    <div className="flex flex-wrap items-center gap-3"><LockKeyhole aria-hidden="true" className="size-5 text-primary" /><h2 className="text-section font-semibold">{t("spaces")}</h2></div>
    <p className="text-caption text-muted-foreground">{t("privacyScope")}</p>
    {showSwitcher && available.length > 0 && <div className="space-y-2"><Label htmlFor="family-space">{t("switchSpace")}</Label><Select value={space?.id || ""} onValueChange={(id) => onAction(() => updateWorkspace((current) => ({ ...current, activeSpaceId: id })))}><SelectTrigger id="family-space" className="w-full"><SelectValue placeholder={t("chooseSpace")} /></SelectTrigger><SelectContent>{available.map((item) => <SelectItem key={item.id} value={item.id}><span lang={item.lang}>{item.name}</span></SelectItem>)}</SelectContent></Select></div>}
    {state.onboarding === "skipped" && !available.length && <p role="status" className="rounded-md bg-secondary-surface p-3 text-caption">{t("skipped")}</p>}
    <details open={state.onboarding === "new" && !available.length} className="rounded-lg border p-4">
      <summary className="min-h-11 cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-ring">{t("setup")}</summary>
      <div className="mt-3 grid grid-cols-1 gap-5">
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (onAction(() => updateWorkspace((current) => createSpace(current, { id: crypto.randomUUID(), name, lang: locale, accountId: DEMO_ACCOUNT_ID, person: DEMO_PERSON })))) setName(""); }}>
          <Label htmlFor="new-family-name">{t("familyName")}</Label><Input id="new-family-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /><Button type="submit" className="w-full whitespace-nowrap"><UsersRound aria-hidden="true" className="size-4 shrink-0" />{t("createFamily")}</Button>
        </form>
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (onAction(() => updateWorkspace((current) => requestMembership(current, code, DEMO_ACCOUNT_ID, Date.now())))) setCode(""); }}>
          <Label htmlFor="family-join-code">{t("joinCode")}</Label><Input id="family-join-code" required inputMode="numeric" maxLength={24} autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} /><Button type="submit" variant="outline" className="w-full whitespace-nowrap">{t("requestJoin")}</Button>
        </form>
      </div>
      <Button className="mt-4" variant="ghost" onClick={() => onAction(() => updateWorkspace((current) => ({ ...current, onboarding: "skipped" })))}>{t("skip")}</Button>
      <details className="mt-3 text-caption"><summary className="cursor-pointer py-3">{t("sampleCodes")}</summary><p>{t("sampleCodesNote")}</p>{DEMO_JOIN_CODES.map((value) => <code key={value} className="my-2 block break-all rounded bg-secondary-surface p-2" lang="en">{value}</code>)}</details>
    </details>
    {requests.length > 0 && <section className="space-y-3" aria-label={t("requests")}><h3 className="font-semibold">{t("requests")}</h3>{requests.map(({ space: item, member }, index) => <div key={item.id} className="space-y-2 rounded-lg border p-3">
      <p className="text-nav">{member.status === "approved" ? <span lang={item.lang}>{item.name}</span> : t("requestNumber", { number: format.number(index + 1) })}</p><p className="text-caption">{t(`status.${member.status}`)}</p>
      <div className="flex flex-wrap gap-2">{member.status === "pending" && <><Button size="sm" variant="outline" onClick={() => transition(item.id, "approved")}>{t("simulateAdminApprove")}</Button><Button size="sm" variant="ghost" onClick={() => transition(item.id, "declined")}>{t("decline")}</Button></>}{member.status === "approved" && <><Button size="sm" onClick={() => transition(item.id, "active")}>{t("consentJoin")}</Button><Button size="sm" variant="ghost" onClick={() => transition(item.id, "declined")}>{t("decline")}</Button></>}</div>
    </div>)}</section>}
    {space && space.ownerId !== DEMO_ACCOUNT_ID && <div className="space-y-2 border-t pt-3">{leaveConfirm ? <><p className="text-caption">{t("leaveWarning")}</p><div className="flex gap-2"><Button variant="outline" onClick={() => setLeaveConfirm(false)}>{t("cancel")}</Button><Button variant="destructive" onClick={() => { transition(space.id, "left"); setLeaveConfirm(false); }}>{t("confirmLeave")}</Button></div></> : <Button variant="outline" onClick={() => setLeaveConfirm(true)}>{t("leave")}</Button>}</div>}
  </CardContent></Card>;
}
