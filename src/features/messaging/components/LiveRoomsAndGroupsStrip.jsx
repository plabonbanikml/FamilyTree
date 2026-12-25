"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Plus, Radio, Users, Video } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function LiveRoomsAndGroupsStrip({
  mobileView,
  spaces,
  allContacts,
  roomThreads,
  groupThreads,
  activeThreadId,
  onSelectThread,
  onOpenRoomDialog,
  onOpenGroupDialog,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();

  return (
    <div
      className={`grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 ${
        mobileView === "chat" ? "hidden lg:grid" : "grid"
      }`}
    >
      {/* LIVE ROOMS */}
      <section className="min-w-0 rounded-2xl border border-success/25 bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <span className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
            <span className="size-2 rounded-full bg-success" />
            {t("living.actions.rooms")}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/rooms"
              className="text-timestamp font-semibold text-primary hover:underline"
            >
              {t("living.seeAll")}
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={spaces.length === 0}
              className="h-7 rounded-full border-success/35 bg-success-soft px-2.5 text-timestamp font-semibold text-success hover:bg-success hover:text-white"
              onClick={onOpenRoomDialog}
            >
              <Plus aria-hidden="true" className="size-3" />
              {t("living.actions.newRoom")}
            </Button>
          </div>
        </div>

        {roomThreads.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-secondary-surface/40 px-3 py-2.5 text-timestamp text-muted-foreground">
            {t("living.rooms.emptyHint")}
          </p>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {roomThreads.map((room) => {
              const active = room.id === activeThreadId;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onSelectThread(room.id)}
                  className={`flex min-w-56 max-w-64 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-success/50 bg-success-soft text-foreground shadow-xs"
                      : "border-border/80 bg-surface hover:border-success/35 hover:bg-success-soft/40"
                  }`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                    {room.roomMode === "video" || room.roomMode === "cinema" ? (
                      <Video aria-hidden="true" className="size-4" />
                    ) : (
                      <Radio aria-hidden="true" className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-caption font-semibold text-foreground">
                      {room.title}
                    </p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">
                      {room.roomMode === "video" || room.roomMode === "cinema"
                        ? t("living.relations.videoRoom")
                        : t("living.relations.voiceRoom")}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-success-soft px-2 py-0.5 text-[0.65rem] font-semibold text-success">
                    {t("living.rooms.liveBadge")}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* GROUPS */}
      <section className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <span className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
            <Users aria-hidden="true" className="size-3.5 text-primary" />
            {t("living.actions.groups")}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/groups"
              className="text-timestamp font-semibold text-primary hover:underline"
            >
              {t("living.seeAll")}
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={allContacts.length === 0}
              className="h-7 rounded-full px-2.5 text-timestamp font-semibold"
              onClick={onOpenGroupDialog}
            >
              <Plus aria-hidden="true" className="size-3" />
              {t("living.actions.newGroup")}
            </Button>
          </div>
        </div>

        {groupThreads.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-secondary-surface/40 px-3 py-2.5 text-timestamp text-muted-foreground">
            {t("living.groupsCreate.emptyHint")}
          </p>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {groupThreads.map((grp) => {
              const active = grp.id === activeThreadId;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => onSelectThread(grp.id)}
                  className={`flex min-w-52 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-primary/45 bg-primary-soft/75 text-foreground shadow-xs"
                      : "border-border/80 bg-surface hover:border-primary/35 hover:bg-primary-soft/30"
                  }`}
                >
                  <MemberAvatar
                    person={{ name: grp.title || t("groups") }}
                    className="size-8 rounded-lg text-[0.7rem]"
                    sizes="32px"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-caption font-semibold text-foreground">
                      {grp.title}
                    </p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">
                      {t("living.directory.membersCount", {
                        count: format.number((grp.participants || []).length),
                      })}
                    </p>
                  </div>
                  {grp.unreadCount > 0 && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
                      {format.number(grp.unreadCount)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
