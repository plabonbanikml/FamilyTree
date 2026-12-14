"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EMERGENCY_CATEGORIES } from "@/features/emergency/utils/emergency";
const EMERGENCY_MEMBERS = [];

export function EmergencyFormDialog({ emergency, memberId, members = [], onSave, children, open: controlledOpen, onOpenChange }) {
  const t = useTranslations("EmergencyFeed");
  const [open, setOpen] = useState(false);
  const dialogOpen = controlledOpen ?? open;
  const setDialogOpen = onOpenChange || setOpen;
  const [error, setError] = useState("");
  const [form, setForm] = useState(() => emergency ? { ...emergency } : { title: "", category: "other", priority: "high", description: "", affectedMemberId: members[0]?.id || "", location: "", visibility: "family", allowedMemberIds: [], attachments: [] });
  useEffect(() => { if (!emergency && !form.affectedMemberId && members[0]) update("affectedMemberId", members[0].id); }, [emergency, form.affectedMemberId, members]);
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function submit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.location.trim()) { setError(t("requiredFields")); return; }
    onSave({ ...form, id: emergency?.id || "emergency-" + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 8)), title: form.title.trim(), description: form.description.trim(), location: form.location.trim(), coordinatorId: emergency?.coordinatorId || memberId, coordinators: emergency?.coordinators || [memberId], participants: emergency?.participants || [memberId], lifecycle: emergency?.lifecycle || "active", slots: emergency?.slots || [], tasks: emergency?.tasks || [], updates: emergency?.updates || [], comments: emergency?.comments || [], history: emergency?.history || [], assignmentRequests: emergency?.assignmentRequests || [], resolutionSummary: emergency?.resolutionSummary || "", createdAt: emergency?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
    setDialogOpen(false); setError("");
  }
  return <Dialog open={dialogOpen} onOpenChange={(value) => { setDialogOpen(value); if (value && emergency) setForm({ ...emergency }); }}><DialogTrigger asChild>{children || <Button><Plus aria-hidden="true" className="size-4" />{t("createEmergency")}</Button>}</DialogTrigger><DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{t(emergency ? "editEmergency" : "quickPost")}</DialogTitle><DialogDescription>{t("formDescription")}</DialogDescription></DialogHeader><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
    <div className="space-y-2 sm:col-span-2"><Label htmlFor="emergency-title">{t("titleLabel")}</Label><Input id="emergency-title" value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={120} required /></div>
    <div className="space-y-2"><Label>{t("category")}</Label><Select value={form.category} onValueChange={(value) => update("category", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{EMERGENCY_CATEGORIES.map((key) => <SelectItem key={key} value={key}>{t(`categories.${key}`)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><Label>{t("priority")}</Label><Select value={form.priority} onValueChange={(value) => update("priority", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["critical", "urgent", "high", "normal"].map((key) => <SelectItem key={key} value={key}>{t(`priorities.${key}`)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><Label>{t("affectedMember")}</Label><Select value={form.affectedMemberId} onValueChange={(value) => update("affectedMemberId", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{members.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-2"><Label htmlFor="emergency-location">{t("location")}</Label><Input id="emergency-location" value={form.location} onChange={(e) => update("location", e.target.value)} maxLength={160} required /></div>
    <div className="space-y-2 sm:col-span-2"><Label htmlFor="emergency-description">{t("description")}</Label><Textarea id="emergency-description" value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={1200} required /></div>
    <div className="space-y-2"><Label>{t("visibility")}</Label><Select value={form.visibility} onValueChange={(value) => update("visibility", value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="family">{t("familyOnly")}</SelectItem><SelectItem value="selected">{t("selectedMembers")}</SelectItem></SelectContent></Select></div>
    {form.visibility === "selected" && <fieldset className="space-y-2"><legend className="text-nav font-medium">{t("authorizedMembers")}</legend>{members.filter((person) => person.id !== memberId).map((person) => <label key={person.id} className="flex min-h-9 items-center gap-2 text-caption"><Checkbox checked={form.allowedMemberIds.includes(person.id)} onCheckedChange={(checked) => update("allowedMemberIds", checked ? [...form.allowedMemberIds, person.id] : form.allowedMemberIds.filter((id) => id !== person.id))} /><span lang="en">{person.name}</span></label>)}</fieldset>}
    <div className="space-y-2 sm:col-span-2"><Label htmlFor="emergency-attachment">{t("attachments")}</Label><Input id="emergency-attachment" type="file" multiple onChange={(e) => update("attachments", [...form.attachments, ...Array.from(e.target.files || []).map((file) => ({ name: file.name, type: file.type }))])} /><p className="text-timestamp text-muted-foreground">{t("localAttachmentNote")}</p></div>
    {error && <p role="alert" className="text-caption text-destructive sm:col-span-2">{error}</p>}<div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("saveEmergency")}</Button></div>
  </form></DialogContent></Dialog>;
}
