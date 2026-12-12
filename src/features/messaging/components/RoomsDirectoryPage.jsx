"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowLeft, Film, Plus, Radio, Search, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LiveRoomStage } from "@/features/messaging/components/LiveRoomStage";

const makeId = (prefix) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 9)}`;

const INITIAL_ROOMS = [
  {
    id: "room-cinema-1",
    isRoom: true,
    roomMode: "cinema",
    videoId: "PM79Epw_cp8",
    name: "Sunday Cinema Room",
    membersOnline: 4,
    messages: [
      { id: "rm-1", sender: "Amina", time: "8:00 PM", body: "Popcorn ready! Starting the family video now." },
    ],
  },
  {
    id: "room-voice-1",
    isRoom: true,
    roomMode: "voice",
    name: "Evening Tea Voice",
    membersOnline: 3,
    messages: [
      { id: "rm-2", sender: "Tariq", time: "6:15 PM", body: "Hop into voice whenever everyone is free." },
    ],
  },
  {
    id: "room-cinema-2",
    isRoom: true,
    roomMode: "cinema",
    videoId: "PM79Epw_cp8",
    name: "Classic Bengali Movie Night",
    membersOnline: 5,
    messages: [
      { id: "rm-3", sender: "Nuhash", time: "9:00 PM", body: "Watching Humayun Ahmed classics together tonight!" },
    ],
  },
  {
    id: "room-voice-2",
    isRoom: true,
    roomMode: "voice",
    name: "Grandparents Story Hour",
    membersOnline: 6,
    messages: [
      { id: "rm-4", sender: "Mariam", time: "5:30 PM", body: "Sharing old village stories with the grandkids." },
    ],
  },
];

export function RoomsDirectoryPage() {
  const t = useTranslations("Messaging");
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [mode, setMode] = useState("cinema");

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      if (filter !== "all" && r.roomMode !== filter) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q);
    });
  }, [rooms, filter, query]);

  function handleCreate(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const id = makeId("room");
    const next = {
      id,
      isRoom: true,
      roomMode: mode,
      videoId: "PM79Epw_cp8",
      name: name.trim(),
      membersOnline: 1,
      messages: [
        {
          id: makeId("m"),
          sender: "Demo",
          time: t("living.justNow"),
          body: t("living.rooms.roomStartedMessage"),
        },
      ],
    };
    setRooms((all) => [next, ...all]);
    setActiveRoomId(id);
    setName("");
    setCreateOpen(false);
    toast.success(t("living.rooms.createdToast"));
  }

  function handleRoomMessage(body) {
    if (!activeRoom) return;
    setRooms((all) =>
      all.map((r) =>
        r.id === activeRoom.id
          ? {
              ...r,
              messages: [
                ...r.messages,
                { id: makeId("m"), sender: "Demo", time: t("living.justNow"), body },
              ],
            }
          : r
      )
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild size="icon" variant="outline" className="size-9 rounded-xl">
            <Link href="/messages?demo=1" aria-label={t("living.directory.backToMessages")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-page font-bold">{t("living.directory.roomsTitle")}</h1>
            <p className="text-caption text-muted-foreground">
              {t("living.directory.roomsSubtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="rounded-xl"
          onClick={() => setCreateOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("living.rooms.startButton")}
        </Button>
      </header>

      {activeRoom && (
        <div className="space-y-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setActiveRoomId(null)}
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            {t("living.directory.allRoomsBack")}
          </Button>
          <LiveRoomStage room={activeRoom} onSendMessage={handleRoomMessage} />
        </div>
      )}

      {!activeRoom && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {["all", "cinema", "voice"].map((key) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={filter === key ? "default" : "outline"}
                  className="h-8 rounded-full px-3.5 text-caption"
                  onClick={() => setFilter(key)}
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("living.directory.searchRooms")}
                className="h-9 rounded-full bg-surface pl-9 text-caption"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((room) => (
              <article
                key={room.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-surface p-5 shadow-xs transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                      {room.roomMode === "cinema" ? (
                        <Film aria-hidden="true" className="size-5" />
                      ) : (
                        <Radio aria-hidden="true" className="size-5" />
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[0.7rem] font-semibold text-emerald-700 dark:text-emerald-400">
                      <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                      {t("living.rooms.liveBadge")}
                    </span>
                  </div>
                  <h2 className="mt-3 text-card-heading font-semibold text-foreground">
                    {room.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-caption text-muted-foreground">
                    <Users aria-hidden="true" className="size-3.5" />
                    {t("living.rooms.inVoiceCount", { count: room.membersOnline })}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  className="mt-4 w-full rounded-xl"
                  onClick={() => setActiveRoomId(room.id)}
                >
                  {t("living.directory.enterRoom")}
                </Button>
              </article>
            ))}
          </div>
        </>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("living.rooms.createTitle")}</DialogTitle>
            <DialogDescription>{t("living.rooms.createDesc")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="block text-caption font-medium">
              {t("living.rooms.nameLabel")}
              <Input
                className="mt-1.5"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("living.rooms.namePlaceholder")}
                required
              />
            </label>
            <label className="block text-caption font-medium">
              {t("living.rooms.typeLabel")}
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cinema">{t("living.rooms.modeCinema")}</SelectItem>
                  <SelectItem value="voice">{t("living.rooms.modeVoice")}</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t("living.cancel")}
              </Button>
              <Button type="submit">{t("living.rooms.startButton")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
