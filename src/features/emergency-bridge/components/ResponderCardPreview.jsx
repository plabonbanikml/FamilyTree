"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Phone,
  Pill,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function ResponderCardPreview({ profile, onTriggerAlert }) {
  const t = useTranslations("EmergencyBridge");
  const [alertSent, setAlertSent] = useState(false);

  if (!profile.active) {
    return (
      <div className="rounded-2xl border border-dashed bg-muted/40 p-6 text-center">
        <ShieldOff className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-3 text-nav font-semibold">{t("responder.pausedTitle")}</p>
        <p className="mt-1 text-caption text-muted-foreground">
          {t("responder.pausedDesc")}
        </p>
      </div>
    );
  }

  const { visibility } = profile;

  function handleNotify() {
    setAlertSent(true);
    if (onTriggerAlert) onTriggerAlert();
  }

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-emergency/40 bg-card shadow-sm">
      {/* Emergency Top Strip */}
      <div className="bg-emergency px-4 py-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-caption font-bold tracking-wide uppercase">
            <ShieldAlert aria-hidden="true" className="size-4" />
            {t("responder.banner")}
          </span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-timestamp font-medium">
            {t("responder.noLogin")}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {/* Identity + Blood Group */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
          <div>
            <h3 className="text-section font-bold text-foreground">
              {profile.name}
            </h3>
            <p className="text-caption text-muted-foreground">
              {t("responder.ageLabel", { age: profile.age })} ·{" "}
              {t(profile.relationKey)}
            </p>
          </div>
          {visibility.showBloodGroup && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emergency/30 bg-emergency-soft px-3.5 py-2 text-emergency">
              <Droplets aria-hidden="true" className="size-4" />
              <span className="text-section font-bold">
                {profile.bloodGroup}
              </span>
            </div>
          )}
        </div>

        {/* Consented Critical Medical Info */}
        <div className="grid gap-3">
          {visibility.showAllergies && (
            <div className="rounded-xl border border-warning/30 bg-warning-soft/70 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-warning">
                <AlertTriangle aria-hidden="true" className="size-3.5" />
                {t("fields.allergies")}
              </p>
              <p className="mt-1 text-caption font-medium text-foreground">
                {profile.allergies || t("responder.noneListed")}
              </p>
            </div>
          )}

          {visibility.showConditions && (
            <div className="rounded-xl border bg-muted/40 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
                <HeartPulse aria-hidden="true" className="size-3.5" />
                {t("fields.conditions")}
              </p>
              <p className="mt-1 text-caption text-foreground">
                {profile.conditions || t("responder.noneListed")}
              </p>
            </div>
          )}

          {visibility.showMedications && (
            <div className="rounded-xl border bg-muted/40 p-3">
              <p className="flex items-center gap-1.5 text-timestamp font-semibold uppercase text-primary">
                <Pill aria-hidden="true" className="size-3.5" />
                {t("fields.medications")}
              </p>
              <p className="mt-1 text-caption text-foreground">
                {profile.medications || t("responder.noneListed")}
              </p>
            </div>
          )}

          {profile.doctorNote && (
            <p className="rounded-lg bg-primary-soft/40 px-3 py-2 text-caption text-foreground">
              {profile.doctorNote}
            </p>
          )}
        </div>

        {/* 1-Tap Family Emergency Contacts */}
        {visibility.showEmergencyContacts && profile.contacts.length > 0 && (
          <div className="space-y-2 border-t pt-4">
            <p className="text-caption font-semibold">
              {t("responder.contactsTitle")}
            </p>
            <div className="space-y-2">
              {profile.contacts.map((contact) => (
                <a
                  key={contact.id}
                  href={`tel:${contact.phone}`}
                  className="flex items-center justify-between gap-3 rounded-xl border bg-background px-3.5 py-2.5 transition hover:border-primary hover:bg-primary-soft/30"
                >
                  <div>
                    <p className="text-caption font-semibold text-foreground">
                      {contact.name}
                    </p>
                    <p className="text-timestamp text-muted-foreground">
                      {contact.relation} · {contact.phone}
                    </p>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <Phone aria-hidden="true" className="size-3" />
                    {t("responder.callNow")}
                  </Badge>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Alert Family Action */}
        <div className="border-t pt-4">
          {alertSent ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-xl bg-success-soft px-3.5 py-2.5 text-caption font-medium text-success"
            >
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
              {t("responder.alertSent")}
            </p>
          ) : (
            <Button
              type="button"
              variant="destructive"
              className="w-full"
              onClick={handleNotify}
            >
              <BellRing aria-hidden="true" className="size-4" />
              {t("responder.notifyFamilyButton")}
            </Button>
          )}
          <p className="mt-2 text-center text-timestamp text-muted-foreground">
            {t("responder.privacyFooter")}
          </p>
        </div>
      </div>
    </article>
  );
}
