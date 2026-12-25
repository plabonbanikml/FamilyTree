"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";

export function ProfileSidebar({
  connections,
  viewedMember,
  isSelf,
  upcomingEvent,
  onSelectConnection,
  onResetToSelf,
}) {
  const t = useTranslations("Profile");
  const format = useFormatter();

  return (
    <aside className="space-y-4">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-sm font-bold text-foreground">
          {t("familyConnections")}
        </h2>
        {connections.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {t("noConnections")}
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {connections.slice(0, 6).map((conn, idx) => {
              const name = conn.name || conn.personName || t("familyMember");
              const selected =
                viewedMember?.personId &&
                viewedMember.personId === (conn.personId || conn.id);
              return (
                <button
                  key={conn.personId || conn.id || idx}
                  type="button"
                  onClick={() => onSelectConnection(conn)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? "bg-primary-soft text-primary"
                      : "hover:bg-secondary-surface"
                  }`}
                >
                  <MemberAvatar
                    person={{ name }}
                    className="size-9 text-xs"
                    sizes="36px"
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                    {name}
                  </span>
                  {(conn.relationship || conn.type) && (
                    <span className="shrink-0 text-[0.7rem] text-muted-foreground">
                      {conn.relationship || conn.type}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {!isSelf && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetToSelf}
            className="mt-3 w-full gap-1.5 rounded-xl text-xs"
          >
            <UserRound className="size-3.5" />
            {t("myProfile")}
          </Button>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <span className="flex size-8 items-center justify-center rounded-lg bg-warning-soft text-warning">
            <CalendarDays aria-hidden="true" className="size-4" />
          </span>
          {t("upcoming")}
        </h2>
        {upcomingEvent ? (
          <Link href="/events" className="mt-3 block hover:underline">
            <p className="text-sm font-semibold text-foreground">
              {upcomingEvent.name}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {format.dateTime(new Date(upcomingEvent.startAt), "short")}
            </p>
          </Link>
        ) : (
          <Link
            href="/events"
            className="mt-3 block text-xs font-medium text-primary hover:underline"
          >
            {t("noUpcomingEvent")}
          </Link>
        )}
      </section>
    </aside>
  );
}
