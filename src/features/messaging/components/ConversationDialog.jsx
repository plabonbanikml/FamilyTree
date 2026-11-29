"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { UsersRound } from "lucide-react";
import { FAMILY_CONTACTS } from "@/mocks/messaging";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ChatAvatar } from "@/features/messaging/components/ChatPrimitives";

export function ConversationDialog({ mode, onCreate, children }) {
  const t = useTranslations("Messaging");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState([]);

  function submit(event) {
    event.preventDefault();
    const contact = FAMILY_CONTACTS.find((person) => person.id === selected[0]) || FAMILY_CONTACTS[0];
    const group = mode === "group";
    onCreate({ id: `chat-${Date.now()}`, type: group ? "group" : "private", name: group ? name.trim() : contact.name, avatar: group ? { initials: name.trim().slice(0, 2).toUpperCase(), name: name.trim(), color: "bg-primary-soft text-primary", group: true } : contact, participantIds: group ? selected : [contact.id], unread: 0, pinned: false, muted: false, archived: false, messages: [] }, "create");
    setOpen(false); setName(""); setSelected([]);
  }

  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild>{children}</DialogTrigger><DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto"><DialogHeader><DialogTitle>{t(mode === "group" ? "newGroup" : "newChat")}</DialogTitle><DialogDescription>{t(mode === "group" ? "newGroupDescription" : "newChatDescription")}</DialogDescription></DialogHeader><form onSubmit={submit} className="space-y-4">{mode === "group" && <div className="space-y-2"><Label htmlFor="group-name">{t("groupName")}</Label><Input id="group-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required placeholder={t("groupNamePlaceholder")} /></div>}<fieldset className="space-y-2"><legend className="mb-2 text-nav font-medium">{t(mode === "group" ? "chooseMembers" : "chooseContact")}</legend>{FAMILY_CONTACTS.map((person) => <label key={person.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted"><input type={mode === "group" ? "checkbox" : "radio"} name="chat-contact" checked={selected.includes(person.id)} onChange={() => setSelected((current) => mode === "group" ? current.includes(person.id) ? current.filter((id) => id !== person.id) : [...current, person.id] : [person.id])} className="accent-primary" /><ChatAvatar person={person} className="size-9" /><span className="flex-1 text-nav" lang="en">{person.name}</span>{person.online && <span className="size-2 rounded-full bg-success" />}</label>)}</fieldset>{mode === "group" && <p className="text-caption text-muted-foreground">{t("groupMockNote")} <UsersRound aria-hidden="true" className="inline size-4" /></p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit" disabled={!selected.length || (mode === "group" && !name.trim())}>{t(mode === "group" ? "createGroup" : "startChat")}</Button></div></form></DialogContent></Dialog>;
}
