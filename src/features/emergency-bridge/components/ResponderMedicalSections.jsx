"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, HeartPulse, Phone, Pill } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function ResponderMedicalSections({ card, visibility, contacts, showContacts }) {
  const t = useTranslations("EmergencyBridge");

  return (
    <>
      {/* Consented Medical Info */}
      <div className="grid gap-2.5">
        {visibility.showAllergies !== false && (
          <div className="rounded-xl border border-warning/35 bg-warning-soft p-3">
            <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-warning">
              <AlertTriangle aria-hidden="true" className="size-3.5" />
              {t("fields.allergies")}
            </p>
            <p className="mt-1 text-caption font-medium text-foreground">
              {card.allergies || t("responder.noneListed")}
            </p>
          </div>
        )}

        {visibility.showConditions !== false && (
          <div className="rounded-xl border border-border bg-secondary-surface/60 p-3">
            <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
              <HeartPulse aria-hidden="true" className="size-3.5" />
              {t("fields.conditions")}
            </p>
            <p className="mt-1 text-caption text-foreground">
              {card.conditions || t("responder.noneListed")}
            </p>
          </div>
        )}

        {visibility.showMedications !== false && (
          <div className="rounded-xl border border-border bg-secondary-surface/60 p-3">
            <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
              <Pill aria-hidden="true" className="size-3.5" />
              {t("fields.medications")}
            </p>
            <p className="mt-1 text-caption text-foreground">
              {card.medications || t("responder.noneListed")}
            </p>
          </div>
        )}

        {card.medicalNotes && (
          <p className="rounded-xl bg-primary-soft/50 px-3 py-2 text-caption text-foreground">
            {card.medicalNotes}
          </p>
        )}
      </div>

      {/* Emergency Contacts */}
      {showContacts && contacts.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-caption font-semibold text-foreground">
            {t("responder.contactsTitle")}
          </p>
          <div className="space-y-2">
            {contacts.map((contact, idx) => (
              <a
                key={contact.id || idx}
                href={`tel:${contact.phone}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 transition hover:border-primary/40 hover:bg-primary-soft/25"
              >
                <div className="min-w-0">
                  <p className="truncate text-caption font-semibold text-foreground">
                    {contact.name}
                  </p>
                  <p className="truncate text-timestamp text-muted-foreground">
                    {contact.relation} · {contact.phone}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0 gap-1">
                  <Phone aria-hidden="true" className="size-3" />
                  {t("responder.manualDial")}
                </Badge>
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
