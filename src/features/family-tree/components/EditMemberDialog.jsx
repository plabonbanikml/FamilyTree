"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function EditMemberDialog({ member, onSave, onClose, canRestrict = false }) {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const [name, setName] = useState(member?.name || "");
  const [gender, setGender] = useState(member?.gender || "unspecified");
  const [genderTouched, setGenderTouched] = useState(false);
  const [visibility, setVisibility] = useState(
    member?.visibility === "RESTRICTED" ? "RESTRICTED" : "FAMILY"
  );
  const [birthYear, setBirthYear] = useState(member?.birthYear ? String(member.birthYear) : "");
  const [isDeceased, setIsDeceased] = useState(Boolean(member?.isDeceased || member?.deathYear));
  const [deathYear, setDeathYear] = useState(member?.deathYear ? String(member.deathYear) : "");
  const [biography, setBiography] = useState(member?.biography || "");
  const [saving, setSaving] = useState(false);
  const maxYear = new Date().getFullYear();

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const details = {
      ...(genderTouched ? { gender: gender === "male" || gender === "female" ? gender : null } : {}),
      birthYear: birthYear ? Number(birthYear) : undefined,
      isDeceased,
      deathYear: isDeceased ? (deathYear ? Number(deathYear) : null) : null,
      biography: biography.trim() || undefined,
      ...(canRestrict ? { visibility } : {}),
    };
    setSaving(true);
    try {
      if (await onSave(member.id, name, member.revision, details)) onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(member)} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle>{t("editPerson")}</DialogTitle>
          <DialogDescription>{t("editPersonHint")}</DialogDescription>
        </DialogHeader>
        {member && (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="edit-member-name" className="text-xs font-semibold">{t("personName")}</Label>
              <Input
                id="edit-member-name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{tree("genderLabel")}</Label>
              <div role="group" aria-label={tree("genderLabel")} className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary-surface/70 p-1">
                {["male", "female", "unspecified"].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={gender === opt}
                    onClick={() => { setGender(opt); setGenderTouched(true); }}
                    className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                      gender === opt
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
                    }`}
                  >
                    {tree(`genderOptions.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-birth-year" className="text-xs font-semibold">{tree("birthYearOptional")}</Label>
                <Input
                  id="edit-birth-year"
                  type="number"
                  min={1000}
                  max={maxYear}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="rounded-xl"
                />
              </div>
              <div className="flex flex-col justify-end space-y-1.5">
                <div className="flex h-9 items-center justify-between rounded-xl border border-border px-3">
                  <span className="text-xs font-medium">{tree("deceasedLabel")}</span>
                  <Switch checked={isDeceased} onCheckedChange={setIsDeceased} aria-label={tree("deceasedLabel")} />
                </div>
              </div>
            </div>

            {isDeceased && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-death-year" className="text-xs font-semibold">{tree("deathYearOptional")}</Label>
                <Input
                  id="edit-death-year"
                  type="number"
                  min={1000}
                  max={maxYear}
                  value={deathYear}
                  onChange={(e) => setDeathYear(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-bio" className="text-xs font-semibold">{tree("bioOptional")}</Label>
              <Textarea
                id="edit-bio"
                rows={3}
                maxLength={300}
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder={tree("bioPlaceholder")}
                className="rounded-xl text-xs"
              />
            </div>

            {canRestrict && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">{t("visibilityLabel")}</Label>
                <div
                  role="group"
                  aria-label={t("visibilityLabel")}
                  className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary-surface/70 p-1"
                >
                  {[
                    { key: "FAMILY", label: t("visibilityFamily") },
                    { key: "RESTRICTED", label: t("visibilityRestricted") },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={visibility === opt.key}
                      onClick={() => setVisibility(opt.key)}
                      className={`min-h-8 rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                        visibility === opt.key
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-border/70 pt-3">
              <Button type="button" variant="outline" className="rounded-xl" disabled={saving} onClick={onClose}>
                {t("cancel")}
              </Button>
              <Button type="submit" className="rounded-xl" disabled={saving}>{t("save")}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
