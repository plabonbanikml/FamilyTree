"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Plus, Share2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function CareMedicalTab({
  today,
  allPeople,
  familyMembers,
  prescriptions,
  effectiveRxRecipient,
  onRecipientChange,
  prescriptionForm,
  onPrescriptionFormChange,
  busy,
  onPostCare,
  onSchedulePrescription,
}) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-warning/35 bg-warning-soft px-4 py-3 text-xs text-foreground">
        <ShieldCheck
          aria-hidden="true"
          className="mr-2 inline size-4 text-warning"
        />
        {t("medicalDisclaimer")}
      </section>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const selectedPerson = allPeople.find((person) => person.id === effectiveRxRecipient);
          if (!prescriptionForm.medicine.trim() || !selectedPerson) {
            return;
          }
          const ok = await onPostCare(
            {
              action: "addPrescription",
              recipientName: selectedPerson.name,
              recipientPersonId: selectedPerson.personId || null,
              medicine: prescriptionForm.medicine.trim(),
              doctor: prescriptionForm.doctor.trim(),
              date: prescriptionForm.date,
              notes: prescriptionForm.notes.trim(),
            },
            "statusUpdateSent"
          );
          if (ok) {
            onPrescriptionFormChange({
              medicine: "",
              doctor: "",
              date: today,
              notes: "",
            });
          }
        }}
        className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs md:grid-cols-5"
      >
        <Select value={effectiveRxRecipient} onValueChange={onRecipientChange}>
          <SelectTrigger className="w-full rounded-xl" aria-label={t("recipient")}>
            <SelectValue placeholder={t("recipient")} />
          </SelectTrigger>
          <SelectContent>
            {allPeople.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={prescriptionForm.medicine}
          onChange={(e) =>
            onPrescriptionFormChange({
              ...prescriptionForm,
              medicine: e.target.value,
            })
          }
          placeholder={t("medicineName")}
          aria-label={t("medicineName")}
          required
          className="rounded-xl"
        />
        <Input
          value={prescriptionForm.doctor}
          onChange={(e) =>
            onPrescriptionFormChange({
              ...prescriptionForm,
              doctor: e.target.value,
            })
          }
          placeholder={t("doctorName")}
          aria-label={t("doctorName")}
          className="rounded-xl"
        />
        <Input
          type="date"
          value={prescriptionForm.date}
          onChange={(e) =>
            onPrescriptionFormChange({
              ...prescriptionForm,
              date: e.target.value,
            })
          }
          aria-label={t("prescriptionDate")}
          className="rounded-xl"
        />
        <Button type="submit" disabled={busy} className="rounded-xl">
          <Plus aria-hidden="true" className="size-4" />
          {t("addPrescription")}
        </Button>
        <Textarea
          className="rounded-xl md:col-span-5"
          value={prescriptionForm.notes}
          onChange={(e) =>
            onPrescriptionFormChange({
              ...prescriptionForm,
              notes: e.target.value,
            })
          }
          placeholder={t("optionalNotes")}
          aria-label={t("optionalNotes")}
        />
      </form>

      {prescriptions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
          {t("noPrescriptions")}
        </p>
      ) : (
        prescriptions.map((rx) => (
          <article
            key={rx.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  {rx.medicine}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {rx.recipientName}
                  {rx.doctor ? ` · ${rx.doctor}` : ""}
                  {rx.date
                    ? ` · ${format.dateTime(new Date(`${rx.date}T12:00`), "short")}`
                    : ""}
                </p>
                {rx.notes && (
                  <p className="mt-2 text-xs text-foreground/85">{rx.notes}</p>
                )}
                {rx.review && (
                  <p className="mt-2 text-xs font-medium text-warning">
                    {t("prescriptionReview")}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="rounded-xl text-xs"
                  onClick={() => onSchedulePrescription(rx)}
                >
                  {t("createMedicationSchedule")}
                </Button>
                {familyMembers.map((person) => {
                  const shared = (rx.sharedWith || []).includes(person.id);
                  return (
                    <Button
                      key={person.id}
                      type="button"
                      size="sm"
                      variant={shared ? "secondary" : "outline"}
                      disabled={busy}
                      className="rounded-xl text-xs"
                      onClick={() =>
                        onPostCare(
                          {
                            action: "toggleSharePrescription",
                            prescriptionId: rx.id,
                            targetUserId: person.id,
                          },
                          "statusUpdateSent"
                        )
                      }
                    >
                      <Share2 aria-hidden="true" className="size-3.5" />
                      {shared
                        ? t("unshareWith", { name: person.name })
                        : t("shareWith", { name: person.name })}
                    </Button>
                  );
                })}
              </div>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
