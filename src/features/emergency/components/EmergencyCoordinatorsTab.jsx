"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function EmergencyCoordinatorsTab({
  emergency,
  manage,
  members,
  memberNameById,
  onPatchAlert,
}) {
  const t = useTranslations("EmergencyFeed");

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <h2 className="text-card-heading font-semibold text-foreground">
        {t("coordinatorManagement")}
      </h2>
      <p className="mt-1 text-caption text-muted-foreground">
        {t("coordinatorPermissionNote")}
      </p>
      <ul className="mt-4 space-y-2">
        {(emergency.coordinators || []).map((id) => (
          <li
            key={id}
            className="flex items-center gap-3 rounded-xl bg-secondary-surface/60 px-3.5 py-2.5 text-nav text-foreground"
          >
            <MemberAvatar
              person={{ name: memberNameById.get(id) || emergency.authorName }}
              className="size-8 text-[0.7rem]"
              sizes="32px"
            />
            <span className="font-medium">
              {memberNameById.get(id) || t("you")}
            </span>
            <span className="ml-auto text-timestamp text-primary">
              {id === emergency.authorId
                ? t("leadCoordinator")
                : t("coCoordinator")}
            </span>
          </li>
        ))}
      </ul>
      {manage && emergency.lifecycle === "active" && members.length > 0 && (
        <Select
          onValueChange={(id) =>
            onPatchAlert({ action: "addCoordinator", coordinatorId: id })
          }
        >
          <SelectTrigger className="mt-4 w-full sm:w-64">
            <SelectValue placeholder={t("addCoordinator")} />
          </SelectTrigger>
          <SelectContent>
            {members
              .filter(
                (person) => !(emergency.coordinators || []).includes(person.id)
              )
              .map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
