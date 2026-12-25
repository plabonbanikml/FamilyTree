"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays, MapPin, ShieldCheck } from "lucide-react";

function ProfileFact({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon aria-hidden="true" className="size-3.5 text-primary" />}
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function ProfileAboutCard({ isSelf, viewedMember, activeProfile, myProfile }) {
  const t = useTranslations("Profile");
  const format = useFormatter();

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <h2 className="text-section font-semibold text-foreground">{t("about")}</h2>
      {!isSelf && viewedMember?.private ? (
        <p className="mt-4 text-caption text-muted-foreground">{t("private")}</p>
      ) : (
        <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <ProfileFact
            icon={MapPin}
            label={t("location")}
            value={activeProfile?.location || t("notAdded")}
          />
          <ProfileFact
            label={t("occupation")}
            value={activeProfile?.occupation || t("notAdded")}
          />
          <ProfileFact
            label={t("education")}
            value={activeProfile?.education || t("notAdded")}
          />
          {activeProfile?.dateOfBirth && (
            <ProfileFact
              icon={CalendarDays}
              label={t("birthday")}
              value={format.dateTime(
                new Date(`${activeProfile.dateOfBirth}T12:00:00`),
                "short"
              )}
            />
          )}
          {(isSelf || activeProfile?.phone) && (
            <ProfileFact
              label={t("contact")}
              value={
                <>
                  {isSelf && myProfile?.email && (
                    <span className="block">{myProfile.email}</span>
                  )}
                  {activeProfile?.phone && (
                    <span className="block">{activeProfile.phone}</span>
                  )}
                </>
              }
            />
          )}
        </dl>
      )}
      <p className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
        {t("privacyNote")}
      </p>
    </section>
  );
}
