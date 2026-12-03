"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function PersonDetailsFields({ value, onChange, allowRestricted = true }) {
  const t = useTranslations("RealFamilyTree");
  const set = (key, next) => onChange({ ...value, [key]: next });
  return <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <div><Label htmlFor="person-birth-year">{t("birthYear")}</Label><Input id="person-birth-year" className="mt-1" type="number" inputMode="numeric" min="1000" max="9999" value={value.birthYear} onChange={(event) => set("birthYear", event.target.value)} /></div>
      <div><Label htmlFor="person-death-year">{t("deathYear")}</Label><Input id="person-death-year" className="mt-1" type="number" inputMode="numeric" min="1000" max="9999" value={value.deathYear} onChange={(event) => set("deathYear", event.target.value)} /></div>
    </div>
    <div><Label htmlFor="person-biography">{t("biography")}</Label><Textarea id="person-biography" className="mt-1" maxLength={500} value={value.biography} onChange={(event) => set("biography", event.target.value)} /></div>
    {allowRestricted && <div><Label htmlFor="person-visibility">{t("visibility")}</Label><Select value={value.visibility} onValueChange={(next) => set("visibility", next)}><SelectTrigger id="person-visibility" className="mt-1 w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="FAMILY">{t("visibilityFamily")}</SelectItem><SelectItem value="RESTRICTED">{t("visibilityRestricted")}</SelectItem></SelectContent></Select><p className="mt-1 text-caption text-muted-foreground">{t("visibilityHint")}</p></div>}
  </div>;
}
