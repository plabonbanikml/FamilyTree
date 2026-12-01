"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateActiveSpace } from "@/features/family-management/client";
import { addDraftPerson } from "@/features/family-tree/domain/relationships";

export function AddMemberDialog({ space, onAction }) {
  const t = useTranslations("FamilyWorkspace");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [distinct, setDistinct] = useState(false);
  const duplicate = space.persons.some((person) => person.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase());
  function submit(event) {
    event.preventDefault();
    if (duplicate && !distinct) return;
    if (onAction(() => updateActiveSpace(space.id, "draftAdded", (current) => addDraftPerson(current, {
      id: crypto.randomUUID(), uid: "", name, lang: /[\u0980-\u09ff]/.test(name) ? "bn" : locale, revision: 0,
    })))) { setName(""); setDistinct(false); setOpen(false); }
  }
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button><UserPlus aria-hidden="true" className="size-4" />{t("addDraft")}</Button></DialogTrigger>
    <DialogContent><DialogHeader><DialogTitle>{t("addDraft")}</DialogTitle><DialogDescription>{t("draftHint")}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={submit}><div className="space-y-2"><Label htmlFor="draft-name">{t("personName")}</Label><Input id="draft-name" required maxLength={80} value={name} onChange={(event) => { setName(event.target.value); setDistinct(false); }} /></div>
        {duplicate && <div className="rounded-lg border border-warning bg-warning-soft p-3"><p className="text-caption">{t("duplicateName")}</p><label className="flex min-h-11 items-center gap-3 text-caption"><input type="checkbox" checked={distinct} onChange={(event) => setDistinct(event.target.checked)} />{t("differentPerson")}</label></div>}
        <div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit" disabled={duplicate && !distinct}>{t("saveDraft")}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
