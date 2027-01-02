"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  findEventMember,
  formatLocalizedNumber,
} from "@/features/events/utils/events";

export function EventGuestsTab({
  guests,
  guestsBy,
  members,
  meId,
  locale,
  organizerDisplay,
  coOrganizers,
  availableCoOrgs,
  selectedCoOrg,
  onSelectCoOrg,
  onAddCoOrganizer,
  canManage = false,
}) {
  const t = useTranslations("Events");

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("guestList")}
        </h2>
        {["going", "maybe", "notGoing", "awaiting"].map((status) => (
          <div key={status} className="mt-4">
            <h3 className="text-xs font-semibold text-muted-foreground">
              {t(status)} · {formatLocalizedNumber(guestsBy(status), locale)}
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {guests
                .filter((guest) => guest.rsvp === status)
                .map((guest, idx) => {
                  const person = findEventMember(members, guest.id);
                  const label =
                    guest.name ||
                    person?.name ||
                    (guest.id === meId ? t("you") : t("familyMember"));
                  return (
                    <span
                      key={guest.id || `g-${idx}`}
                      className="rounded-full bg-secondary-surface px-3 py-1 text-xs font-medium text-foreground"
                    >
                      {label}
                    </span>
                  );
                })}
              {!guests.some((guest) => guest.rsvp === status) && (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-foreground">{t("organizers")}</h2>
        <p className="text-xs text-foreground">
          {organizerDisplay} ·{" "}
          <span className="text-muted-foreground">{t("organizer")}</span>
        </p>
        {coOrganizers.map((id) => (
          <p key={id} className="text-xs text-foreground">
            {findEventMember(members, id)?.name || t("familyMember")} ·{" "}
            <span className="text-muted-foreground">{t("coOrganizer")}</span>
          </p>
        ))}

        {canManage && availableCoOrgs.length > 0 && (
          <div className="space-y-2 border-t border-border pt-3">
            <Select value={selectedCoOrg} onValueChange={onSelectCoOrg}>
              <SelectTrigger className="w-full rounded-xl text-xs">
                <SelectValue placeholder={t("selectCoOrganizer")} />
              </SelectTrigger>
              <SelectContent>
                {availableCoOrgs.map((person) => (
                  <SelectItem key={person.id} value={person.userId || person.id}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!selectedCoOrg}
              onClick={onAddCoOrganizer}
              className="w-full rounded-xl text-xs"
            >
              {t("addCoOrganizer")}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
