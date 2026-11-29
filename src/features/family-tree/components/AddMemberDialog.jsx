"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { INVITATION_DIRECTORY } from "@/mocks/familyTree";
import { createInvitation } from "@/features/family-tree/utils/familyTree";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const RELATIONSHIP_KEYS = ["parent", "child", "sibling", "spouse", "grandparent", "auntUncle", "cousin", "other"];

export function AddMemberDialog({ invitations, onCreate }) {
  const t = useTranslations("FamilyTree");
  const { user } = useDemoUser();
  const [open, setOpen] = useState(false);
  const [uid, setUid] = useState("");
  const [relationship, setRelationship] = useState("");
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const result = createInvitation({
      uid, relationship, directory: INVITATION_DIRECTORY,
      existing: invitations, selfUid: user?.uid || "",
    });
    if (!result.ok) {
      setError(result.reason);
      requestAnimationFrame(() => document.getElementById(result.reason === "relationshipRequired" ? "invite-relationship" : "invite-uid")?.focus());
      return;
    }
    onCreate(result.invitation);
    setUid("");
    setRelationship("");
    setError(null);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(null); }}>
      <DialogTrigger asChild>
        <Button type="button"><UserPlus aria-hidden="true" className="size-4" />{t("addMember")}</Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("addTitle")}</DialogTitle>
          <DialogDescription>{t("addDescription")}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="invite-uid">{t("uidInput")}</Label>
            <Input id="invite-uid" name="invite-uid" autoComplete="off" value={uid} onChange={(event) => { setUid(event.target.value); setError(null); }} placeholder="FT-MOCK-011" aria-invalid={Boolean(error && error !== "relationshipRequired")} aria-describedby={error && error !== "relationshipRequired" ? "invite-error" : "invite-hint"} />
            <p id="invite-hint" className="text-caption text-muted-foreground">{t("uidHint")}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-relationship">{t("relationship")}</Label>
            <Select value={relationship} onValueChange={(value) => { setRelationship(value); setError(null); }}>
              <SelectTrigger id="invite-relationship" className="w-full" aria-invalid={error === "relationshipRequired"} aria-describedby={error === "relationshipRequired" ? "invite-error" : undefined}>
                <SelectValue placeholder={t("selectRelationship")} />
              </SelectTrigger>
              <SelectContent>
                {RELATIONSHIP_KEYS.map((key) => <SelectItem key={key} value={key}>{t(`relationships.${key}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {error && <p id="invite-error" role="alert" className="text-caption text-destructive">{t(`errors.${error}`)}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button type="submit">{t("sendInvitation")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
