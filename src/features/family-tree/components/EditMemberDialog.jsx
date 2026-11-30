"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const RELATIONSHIP_KEYS = ["parent", "child", "sibling", "spouse", "grandparent", "auntUncle", "cousin", "other"];

export function EditMemberDialog({ member, onSave, onClose }) {
  const t = useTranslations("FamilyTree");
  const [name, setName] = useState(member?.name || "");
  const [relationship, setRelationship] = useState(member?.relationship || "other");
  const [error, setError] = useState(false);

  function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError(true);
      return;
    }
    onSave(member.id, { name, relationship });
    onClose();
  }

  return (
    <Dialog open={Boolean(member)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("editMemberTitle")}</DialogTitle>
          <DialogDescription>{t("editMemberDescription")}</DialogDescription>
        </DialogHeader>
        {member && <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-member-name">{t("memberName")}</Label>
            <Input id="edit-member-name" value={name} onChange={(event) => { setName(event.target.value); setError(false); }} aria-invalid={error} aria-describedby={error ? "edit-member-error" : undefined} maxLength={80} />
            {error && <p id="edit-member-error" role="alert" className="text-caption text-destructive">{t("nameRequired")}</p>}
          </div>
          {member.relationship ? <div className="space-y-2">
            <Label htmlFor="edit-member-relationship">{t("relationship")}</Label>
            <Select value={relationship} onValueChange={setRelationship}>
              <SelectTrigger id="edit-member-relationship" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{RELATIONSHIP_KEYS.map((key) => <SelectItem key={key} value={key}>{t(`relationships.${key}`)}</SelectItem>)}</SelectContent>
            </Select>
          </div> : <div className="space-y-1"><Label>{t("roleLabel")}</Label><p className="text-nav">{t(`roles.${member.roleKey}`)}</p></div>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>{t("cancel")}</Button>
            <Button type="submit">{t("saveMember")}</Button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>
  );
}
