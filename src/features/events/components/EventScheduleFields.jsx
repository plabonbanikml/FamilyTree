"use client";

import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function EventScheduleFields({
  form,
  members,
  filteredMembers,
  guestQuery,
  onFieldChange,
  onGuestQueryChange,
  onToggleGuest,
}) {
  const t = useTranslations("Events");

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="event-start" className="text-xs font-semibold">
            {t("start")}
          </Label>
          <Input
            id="event-start"
            type="datetime-local"
            value={form.start}
            onChange={(event) => onFieldChange("start", event.target.value)}
            required
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="event-end" className="text-xs font-semibold">
            {t("end")}
          </Label>
          <Input
            id="event-end"
            type="datetime-local"
            value={form.end}
            onChange={(event) => onFieldChange("end", event.target.value)}
            required
            className="rounded-xl"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-medium text-foreground">
        <Checkbox
          checked={Boolean(form.allDay)}
          onCheckedChange={(value) => onFieldChange("allDay", Boolean(value))}
        />
        {t("allDay")}
      </label>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-3">
          <Label htmlFor="event-location" className="text-xs font-semibold">
            {t("location")}
          </Label>
          <Input
            id="event-location"
            value={form.location}
            onChange={(event) => onFieldChange("location", event.target.value)}
            placeholder={t("locationPlaceholder")}
            className="rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-visibility" className="text-xs font-semibold">
            {t("visibility")}
          </Label>
          <Select
            value={form.visibility}
            onValueChange={(value) => onFieldChange("visibility", value)}
          >
            <SelectTrigger id="event-visibility" className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="family">{t("familyOnly")}</SelectItem>
              <SelectItem value="invited">{t("invitedOnly")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-reminder" className="text-xs font-semibold">
            {t("reminder")}
          </Label>
          <Select
            value={form.reminder}
            onValueChange={(value) => onFieldChange("reminder", value)}
          >
            <SelectTrigger id="event-reminder" className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["none", "1hour", "1day", "1week"].map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`reminders.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-recurrence" className="text-xs font-semibold">
            {t("recurrence")}
          </Label>
          <Select
            value={form.recurrence}
            onValueChange={(value) => onFieldChange("recurrence", value)}
          >
            <SelectTrigger id="event-recurrence" className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["none", "weekly", "monthly", "yearly"].map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`recurrences.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2.5 rounded-xl border border-border bg-secondary-surface/40 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">
            {t("inviteFamily")}
          </span>
          <div className="relative w-full max-w-[13rem]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={guestQuery}
              onChange={(event) => onGuestQueryChange(event.target.value)}
              placeholder={t("searchMembersPlaceholder")}
              className="h-8 rounded-lg pl-8 text-xs"
            />
          </div>
        </div>

        {members.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("noMembersAvailable")}
          </p>
        ) : (
          <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {filteredMembers.map((person) => {
              const memberKey = person.userId || person.id;
              const checked = form.guests.some(
                (guest) =>
                  (typeof guest === "string" ? guest : guest.id) === memberKey
              );
              return (
                <label
                  key={person.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                    checked
                      ? "border-primary bg-primary-soft/50"
                      : "border-border bg-surface hover:border-primary/40"
                  }`}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleGuest(person)}
                  />
                  <MemberAvatar
                    person={{ name: person.name, avatar: person.avatar || null }}
                    variant="compact"
                    sizeClass="size-6 text-[10px]"
                    sizes="24px"
                  />
                  <span className="min-w-0 truncate font-medium text-foreground">
                    {person.name}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
