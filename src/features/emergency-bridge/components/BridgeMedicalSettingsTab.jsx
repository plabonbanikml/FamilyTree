"use client";

import { useTranslations } from "next-intl";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BLOOD_GROUPS } from "@/features/emergency-bridge/hooks/useEmergencyBridge";

const VISIBILITY_KEYS = [
  "showBloodGroup",
  "showAllergies",
  "showConditions",
  "showMedications",
  "showEmergencyContacts",
  "notifyFamilyOnScan",
];

export function BridgeMedicalSettingsTab({
  card,
  medicalDraft,
  onMedicalDraftChange,
  saving,
  onUpdateCard,
}) {
  const t = useTranslations("EmergencyBridge");

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onUpdateCard({
            bloodGroup: medicalDraft.bloodGroup,
            age: medicalDraft.age ? Number(medicalDraft.age) : null,
            allergies: medicalDraft.allergies,
            conditions: medicalDraft.conditions,
            medications: medicalDraft.medications,
            medicalNotes: medicalDraft.medicalNotes,
          });
        }}
        className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
      >
        <div>
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("settings.medicalTitle")}
          </h2>
          <p className="mt-1 text-caption text-muted-foreground">
            {t("settings.medicalSubtitle")}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-caption font-medium">
            {t("fields.bloodGroup")}
            <Select
              value={medicalDraft.bloodGroup}
              onValueChange={(val) =>
                onMedicalDraftChange((curr) => ({ ...curr, bloodGroup: val }))
              }
            >
              <SelectTrigger className="mt-1.5 w-full rounded-xl">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {BLOOD_GROUPS.map((group) => (
                  <SelectItem key={group} value={group}>
                    {group}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="block text-caption font-medium">
            {t("fields.age")}
            <Input
              className="mt-1.5 rounded-xl"
              type="number"
              min={1}
              max={120}
              value={medicalDraft.age}
              onChange={(e) =>
                onMedicalDraftChange((curr) => ({ ...curr, age: e.target.value }))
              }
            />
          </label>
        </div>

        <label className="block text-caption font-medium">
          {t("fields.allergies")}
          <Input
            className="mt-1.5 rounded-xl"
            value={medicalDraft.allergies}
            onChange={(e) =>
              onMedicalDraftChange((curr) => ({
                ...curr,
                allergies: e.target.value,
              }))
            }
          />
        </label>

        <label className="block text-caption font-medium">
          {t("fields.conditions")}
          <Input
            className="mt-1.5 rounded-xl"
            value={medicalDraft.conditions}
            onChange={(e) =>
              onMedicalDraftChange((curr) => ({
                ...curr,
                conditions: e.target.value,
              }))
            }
          />
        </label>

        <label className="block text-caption font-medium">
          {t("fields.medications")}
          <Textarea
            className="mt-1.5 min-h-20 rounded-xl"
            value={medicalDraft.medications}
            onChange={(e) =>
              onMedicalDraftChange((curr) => ({
                ...curr,
                medications: e.target.value,
              }))
            }
          />
        </label>

        <label className="block text-caption font-medium">
          {t("fields.doctorNote")}
          <Textarea
            className="mt-1.5 min-h-16 rounded-xl"
            value={medicalDraft.medicalNotes}
            onChange={(e) =>
              onMedicalDraftChange((curr) => ({
                ...curr,
                medicalNotes: e.target.value,
              }))
            }
          />
        </label>

        <Button type="submit" disabled={saving} className="rounded-xl">
          <Save aria-hidden="true" className="size-4" />
          {t("saveMedical")}
        </Button>
      </form>

      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("settings.consentTitle")}
          </h2>
          <p className="mt-1 text-caption text-muted-foreground">
            {t("settings.consentSubtitle")}
          </p>
        </div>

        <div className="space-y-3">
          {VISIBILITY_KEYS.map((key) => (
            <div
              key={key}
              className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface p-3.5"
            >
              <div>
                <p className="text-caption font-semibold text-foreground">
                  {t(`settings.toggles.${key}.label`)}
                </p>
                <p className="mt-0.5 text-timestamp text-muted-foreground">
                  {t(`settings.toggles.${key}.desc`)}
                </p>
              </div>
              <Switch
                checked={card.visibility?.[key] !== false}
                disabled={saving}
                onCheckedChange={() =>
                  onUpdateCard({
                    visibility: {
                      ...(card.visibility || {}),
                      [key]: card.visibility?.[key] === false,
                    },
                  })
                }
                aria-label={t(`settings.toggles.${key}.label`)}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
