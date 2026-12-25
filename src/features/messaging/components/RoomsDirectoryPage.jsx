"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowLeft,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Users,
  Video,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRoomsDirectory } from "@/features/messaging/hooks/useRoomsDirectory";
import { LiveRoomStage } from "@/features/messaging/components/LiveRoomStage";
import { CreateRoomDialog } from "@/features/messaging/components/CreateRoomDialog";

export function RoomsDirectoryPage() {
  const t = useTranslations("Messaging");
  const format = useFormatter();
  const dir = useRoomsDirectory();

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            asChild
            size="icon"
            variant="outline"
            className="size-9 rounded-xl"
          >
            <Link href="/messages" aria-label={t("living.directory.backToMessages")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-page font-bold text-foreground">
              {t("living.directory.roomsTitle")}
            </h1>
            <p className="text-caption text-muted-foreground">
              {t("living.directory.roomsSubtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="rounded-xl"
          onClick={() => dir.setCreateOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("living.rooms.startButton")}
        </Button>
      </header>

      {dir.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("living.loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={dir.loadRooms}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("living.retry")}
          </Button>
        </div>
      )}

      {dir.activeRoom && (
        <div className="space-y-3">
          <Button type="button" size="sm" variant="ghost" onClick={dir.closeActiveRoom}>
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {t("living.directory.allRoomsBack")}
          </Button>
          <LiveRoomStage
            room={dir.activeRoom}
            messages={dir.roomMessages}
            currentUser={{ id: dir.sessionUserId, name: dir.sessionUserName }}
            overlayOpen={dir.createOpen}
            onSendMessage={dir.handleRoomMessage}
          />
        </div>
      )}

      {!dir.activeRoom && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {["all", "video", "voice"].map((key) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={dir.filter === key ? "default" : "outline"}
                  className="h-8 rounded-full px-3.5 text-caption"
                  onClick={() => dir.setFilter(key)}
                >
                  {t(`living.directory.roomFilters.${key}`)}
                </Button>
              ))}
            </div>

            <label className="relative sm:w-64">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-2.5 size-4 text-muted-foreground"
              />
              <Input
                value={dir.query}
                onChange={(e) => dir.setQuery(e.target.value)}
                placeholder={t("living.directory.searchRooms")}
                className="h-9 rounded-full bg-surface pl-9 text-caption"
              />
            </label>
          </div>

          {dir.effectiveLoading && dir.rooms.length === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))}
            </div>
          ) : dir.filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <Radio aria-hidden="true" className="mx-auto size-8 text-muted-foreground/60" />
              <p className="mt-2 text-caption text-muted-foreground">
                {dir.rooms.length > 0
                  ? t("living.rooms.noMatchingRooms")
                  : t("living.rooms.emptyHint")}
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-4 rounded-xl"
                onClick={() => dir.setCreateOpen(true)}
              >
                <Plus aria-hidden="true" className="size-4" />
                {t("living.rooms.startButton")}
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dir.filtered.map((room) => {
                const count = (room.activeParticipants || []).length;
                return (
                  <article
                    key={room.id}
                    className="flex flex-col justify-between rounded-2xl border border-success/25 bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-success-soft text-success">
                          {room.roomMode === "video" || room.roomMode === "cinema" ? (
                            <Video aria-hidden="true" className="size-5" />
                          ) : (
                            <Radio aria-hidden="true" className="size-5" />
                          )}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-success-soft px-2.5 py-0.5 text-[0.7rem] font-semibold text-success">
                          <span className="size-1.5 rounded-full bg-success" />
                          {t("living.rooms.liveBadge")}
                        </span>
                      </div>
                      <h2 className="mt-3 text-card-heading font-semibold text-foreground">
                        {room.title}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-caption text-muted-foreground">
                        <Users aria-hidden="true" className="size-3.5" />
                        {room.roomMode === "video" || room.roomMode === "cinema"
                          ? t("living.rooms.inVideoCount", {
                              count: format.number(count),
                            })
                          : t("living.rooms.inVoiceCount", {
                              count: format.number(count),
                            })}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      className="mt-4 w-full rounded-xl"
                      onClick={() => dir.setActiveRoomId(room.id)}
                    >
                      {t("living.directory.enterRoom")}
                    </Button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <CreateRoomDialog
        open={dir.createOpen}
        onOpenChange={dir.setCreateOpen}
        creating={dir.creating}
        onSubmit={dir.handleCreate}
      />
    </main>
  );
}
