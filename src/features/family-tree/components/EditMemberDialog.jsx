"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function EditMemberDialog({ member, onSave, onClose }) {
  const t = useTranslations("FamilyWorkspace");
  const [name, setName] = useState(member?.name || "");
  return <Dialog open={Boolean(member)} onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{t("editPerson")}</DialogTitle><DialogDescription>{t("editPersonHint")}</DialogDescription></DialogHeader>{member && <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (onSave(member.id, name, member.revision)) onClose(); }}><Label htmlFor="edit-member-name">{t("personName")}</Label><Input id="edit-member-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>{t("cancel")}</Button><Button type="submit">{t("save")}</Button></div></form>}</DialogContent></Dialog>;
}
