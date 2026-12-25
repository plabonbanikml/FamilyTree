"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateActiveSpace } from "@/features/family-management/client";
import { proposeRelationship, reviewRelationship, RELATION_TYPES } from "@/features/family-tree/domain/relationships";

export function RelationshipPanel({ space, onAction, onRefresh, focusPersonId }) {
  const t = useTranslations("FamilyWorkspace");
  const realTree = useTranslations("RealFamilyTree");
  const persons = space.persons.filter((person) => !person.draft);
  const [from, setFrom] = useState(focusPersonId || persons[0]?.id || "");
  const [to, setTo] = useState("");
  const [type, setType] = useState("");
  const [replacesId, setReplacesId] = useState(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const name = (id) => space.persons.find((person) => person.id === id)?.name || t("unknown");

  async function requestDb(url, method, body) {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || "generic");
    return result;
  }

  async function withDbAction(action) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await action();
      await onRefresh?.();
      return true;
    } catch (error) {
      onAction(() => { throw error; });
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function propose(edge, replace = null, operation = "upsert") {
    if (!space.isDbSpace) {
      return onAction(() => updateActiveSpace(space.id, "relationshipProposed", (current) => proposeRelationship(current, { id: crypto.randomUUID(), edge, replacesId: replace, operation })));
    }
    return withDbAction(() => requestDb(`/api/family-spaces/${space.id}/relationship-proposals`, "POST", {
      from: edge.from, to: edge.to, type: edge.type, replacesId: replace, operation,
    }));
  }

  function review(proposal, decision) {
    if (!space.isDbSpace) {
      return onAction(() => updateActiveSpace(space.id, "relationshipReviewed", (current) => reviewRelationship(current, proposal.id, decision)));
    }
    return withDbAction(() => requestDb(`/api/family-spaces/${space.id}/relationship-proposals/${proposal.id}`, "PATCH", { decision }));
  }

  function submit(event) {
    event.preventDefault();
    const result = propose({ from, to, type }, replacesId);
    if (space.isDbSpace) {
      result.then((ok) => { if (ok) setReplacesId(null); });
    } else if (result) {
      setReplacesId(null);
    }
  }
  const personSelect = (id, value, setter, label) => <div className="space-y-2"><Label htmlFor={id}>{t(label)}</Label><Select value={value} onValueChange={setter}><SelectTrigger id={id} className="w-full"><SelectValue placeholder={t("choosePerson")} /></SelectTrigger><SelectContent>{persons.map((person) => <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span></SelectItem>)}</SelectContent></Select></div>;
  const description = (edge) => <><bdi>{name(edge.from)}</bdi> — {t(`types.${edge.type}`)} → <bdi>{name(edge.to)}</bdi></>;
  return <section className="space-y-4 rounded-xl border bg-card p-4" aria-labelledby="relationship-title">
    <h2 id="relationship-title" className="text-section font-semibold">{t("relationshipsTitle")}</h2>
    <p className="text-caption text-muted-foreground">{space.isDbSpace ? realTree("relationshipHint") : t("relationshipHint")}</p>
    <form className="grid gap-3 md:grid-cols-3" onSubmit={submit}>
      {personSelect("relationship-from", from, setFrom, "fromPerson")}
      <div className="space-y-2"><Label htmlFor="relationship-type">{t("relationshipType")}</Label><Select value={type} onValueChange={setType}><SelectTrigger id="relationship-type" className="w-full"><SelectValue placeholder={t("chooseRelationship")} /></SelectTrigger><SelectContent>{RELATION_TYPES.map((item) => <SelectItem key={item} value={item}>{t(`types.${item}`)}</SelectItem>)}</SelectContent></Select></div>
      {personSelect("relationship-to", to, setTo, "toPerson")}
      <div className="flex flex-wrap gap-2 md:col-span-3"><Button type="submit" disabled={!from || !to || !type || (space.isDbSpace && saving)}>{t(replacesId ? "proposeCorrection" : "proposeLink")}</Button>{replacesId && <Button type="button" variant="outline" onClick={() => setReplacesId(null)}>{t("cancel")}</Button>}</div>
    </form>
    <div className="space-y-2">
      {space.proposals.map((proposal) => (
        <article key={proposal.id} className="space-y-2 rounded-lg border bg-secondary-surface p-3">
          <p className="break-words text-nav">{description(proposal.edge)}</p>
          <p className="text-caption">
            {t(proposal.operation === "remove" ? "removeProposal" : proposal.replacesId ? "correctionProposal" : "newProposal")} · {t(`status.${proposal.status}`)}
          </p>
          {proposal.previousEdge && <p className="text-caption text-muted-foreground">{t("previous")}: {description(proposal.previousEdge)}</p>}
          {proposal.status === "pending" && (!space.isDbSpace || ["OWNER", "ADMIN"].includes(space.role)) && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={space.isDbSpace && saving} onClick={() => review(proposal, "confirmed")}>
                {t(space.isDbSpace ? "approve" : "simulateRelationshipConsent")}
              </Button>
              <Button size="sm" variant="ghost" disabled={space.isDbSpace && saving} onClick={() => review(proposal, "declined")}>{t("decline")}</Button>
            </div>
          )}
        </article>
      ))}
    </div>
    <details><summary className="cursor-pointer py-3 font-medium">{t("existingLinks")}</summary><div className="space-y-2">{space.relationships.map((edge) => <div key={edge.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><p className="min-w-0 break-words text-caption">{description(edge)}</p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setFrom(edge.from); setTo(edge.to); setType(edge.type); setReplacesId(edge.id); document.getElementById("relationship-from")?.focus(); }}>{t("correct")}</Button><Button size="sm" variant="ghost" disabled={space.isDbSpace && saving} onClick={() => propose(edge, edge.id, "remove")}>{t("requestRemove")}</Button></div></div>)}</div></details>
  </section>;
}
