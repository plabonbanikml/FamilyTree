"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function NewConversationDialog({ open, onOpenChange, mode, spaces, onCreate, busy }) {
  const t = useTranslations("MessagingReal");
  const [spaceId, setSpaceId] = useState("");
  const [memberIds, setMemberIds] = useState([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState(false);
  const effectiveSpaceId = spaces.some((space) => space.id === spaceId) ? spaceId : spaces[0]?.id || "";
  const selectedSpace = spaces.find((space) => space.id === effectiveSpaceId);

  async function submit(event) {
    event.preventDefault();
    if (!effectiveSpaceId || !memberIds.length || (mode === "GROUP" && !title.trim())) return;
    const created = await onCreate({ spaceId: effectiveSpaceId, kind: mode, memberIds,
      ...(mode === "GROUP" ? { title: title.trim() } : {}) });
    if (created) { onOpenChange(false); setMemberIds([]); setTitle(""); setError(false); }
    else setError(true);
  }

  return <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
    <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{t(mode === "GROUP" ? "newGroup" : "newChat")}</DialogTitle>
        <DialogDescription>{t(mode === "GROUP" ? "groupDescription" : "directDescription")}</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="space-y-5">
        {error && <p role="alert" className="rounded-lg border border-destructive p-3 text-caption text-destructive">{t("saveFailed")}</p>}
        {!spaces.length ? <p className="rounded-lg border border-dashed p-4 text-caption text-muted-foreground">{t("noFamily")}</p> : <>
          <div className="space-y-2"><Label htmlFor="message-space">{t("space")}</Label>
            <Select value={effectiveSpaceId} onValueChange={(value) => { setSpaceId(value); setMemberIds([]); }}>
              <SelectTrigger id="message-space" className="w-full"><SelectValue placeholder={t("chooseSpace")} /></SelectTrigger>
              <SelectContent>{spaces.map((space) => <SelectItem key={space.id} value={space.id}><span lang={space.lang}>{space.name}</span></SelectItem>)}</SelectContent>
            </Select></div>
          {mode === "GROUP" && <div className="space-y-2"><Label htmlFor="message-group-name">{t("groupName")}</Label>
            <Input id="message-group-name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder={t("groupNamePlaceholder")} required /></div>}
          <fieldset className="space-y-1"><legend className="mb-2 text-nav font-semibold">{t(mode === "GROUP" ? "members" : "chooseMember")}</legend>
            {selectedSpace?.members.length ? selectedSpace.members.map((member) => <label key={member.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 hover:bg-secondary-surface focus-within:outline-2 focus-within:outline-ring">
              <input type={mode === "GROUP" ? "checkbox" : "radio"} name="message-member" checked={memberIds.includes(member.id)}
                onChange={() => setMemberIds((current) => mode === "GROUP"
                  ? current.includes(member.id) ? current.filter((id) => id !== member.id) : [...current, member.id]
                  : [member.id])} className="accent-primary" />
              <span lang={/[\u0980-\u09ff]/.test(member.name) ? "bn" : "en"} className="min-w-0 flex-1 truncate text-nav">{member.name}</span>
            </label>) : <p className="rounded-lg border border-dashed p-4 text-caption text-muted-foreground">{t("noFamily")}</p>}
          </fieldset>
        </>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>{t("cancel")}</Button>
          <Button type="submit" loading={busy} disabled={!effectiveSpaceId || !memberIds.length || (mode === "GROUP" && !title.trim())}>{t(mode === "GROUP" ? "createGroup" : "createDirect")}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
