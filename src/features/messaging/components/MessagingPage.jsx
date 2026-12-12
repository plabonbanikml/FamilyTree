"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toast } from "sonner";
import {
  Bookmark,
  BookmarkCheck,
  Film,
  Heart,
  Plus,
  Radio,
  Search,
  SendHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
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

const INITIAL_THREADS = [
  {
    id: "dock-mariam",
    group: "family",
    name: "Mariam Begum",
    shortName: "Mariam",
    relationKey: "living.relations.grandmother",
    avatar: "/images/family/Fatemabegum_1stgen.jpg",
    unread: 1,
    messages: [
      {
        id: "m-1",
        type: "text",
        from: "them",
        sender: "Mariam Begum",
        time: "9:15 AM",
        body: "Did you eat breakfast properly today? Don't rush out to class on an empty stomach.",
        keepsake: true,
      },
      {
        id: "m-2",
        type: "text",
        from: "them",
        sender: "Mariam Begum",
        time: "9:20 AM",
        body: "Whenever you feel tired during exam week, remember that your whole family is proud of your effort.",
        keepsake: false,
      },
    ],
  },
  {
    id: "dock-amina",
    group: "family",
    name: "Amina Rahman",
    shortName: "Amina",
    relationKey: "living.relations.sister",
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    unread: 1,
    messages: [
      {
        id: "m-3",
        type: "text",
        from: "them",
        sender: "Amina Rahman",
        time: "Yesterday",
        body: "I found the old photo album from our Cox's Bazar trip! Bringing it over this Friday evening.",
        keepsake: false,
      },
      {
        id: "m-4",
        type: "blessing",
        from: "me",
        sender: "Demo",
        time: "Yesterday",
        kind: "thinking",
      },
    ],
  },
  {
    id: "dock-tariq",
    group: "family",
    name: "Tariq Rahman",
    shortName: "Tariq",
    relationKey: "living.relations.father",
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    unread: 0,
    messages: [
      {
        id: "m-5",
        type: "text",
        from: "them",
        sender: "Tariq Rahman",
        time: "2 days ago",
        body: "Grandmother's blood pressure check went well today. Doctor said to continue the morning routine.",
        keepsake: true,
      },
    ],
  },
  {
    id: "dock-cinema",
    group: "rooms",
    isRoom: true,
    roomMode: "cinema",
    videoId: "PM79Epw_cp8",
    name: "Sunday Cinema Room",
    shortName: "Cinema",
    relationKey: "living.relations.cinemaRoom",
    avatar: "/images/editorial/festival-lights.jpg",
    unread: 2,
    messages: [
      {
        id: "rm-1",
        type: "text",
        from: "them",
        sender: "Amina",
        time: "8:00 PM",
        body: "Popcorn ready! Starting the family video now.",
        keepsake: false,
      },
      {
        id: "rm-2",
        type: "text",
        from: "them",
        sender: "Nuhash",
        time: "8:02 PM",
        body: "Joining voice in 1 minute!",
        keepsake: false,
      },
    ],
  },
  {
    id: "dock-voice",
    group: "rooms",
    isRoom: true,
    roomMode: "voice",
    name: "Evening Tea Voice",
    shortName: "Tea Talk",
    relationKey: "living.relations.voiceRoom",
    avatar: "/images/editorial/multigen-garden.avif",
    unread: 0,
    messages: [
      {
        id: "rm-3",
        type: "text",
        from: "them",
        sender: "Tariq",
        time: "6:15 PM",
        body: "Hop into voice whenever everyone is free after tea.",
        keepsake: false,
      },
    ],
  },
  {
    id: "dock-group-dinner",
    group: "groups",
    name: "Friday Dinner Group",
    shortName: "Dinner",
    relationKey: "living.relations.groupChat",
    avatar: "/images/editorial/birthday-candles.jpg",
    unread: 1,
    messages: [
      {
        id: "grp-1",
        type: "text",
        from: "them",
        sender: "Amina Rahman",
        time: "10:05 AM",
        body: "Who is bringing sweets for Friday's dinner at Dadi's house?",
        keepsake: false,
      },
    ],
  },
  {
    id: "dock-rafiq",
    group: "friends",
    name: "Rafiq Hasan",
    shortName: "Rafiq",
    relationKey: "living.relations.verifiedFriend",
    avatar: "/images/family/Ahsan_Habib_gen3.jpg",
    unread: 0,
    messages: [
      {
        id: "m-8",
        type: "text",
        from: "them",
        sender: "Rafiq Hasan",
        time: "3 days ago",
        body: "Lovely connecting with you on Social Feed! Hope your family is doing well.",
        keepsake: false,
      },
    ],
  },
];

export function MessagingPage() {
  const t = useTranslations("Messaging");

  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [groupFilter, setGroupFilter] = useState("all");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [activeId, setActiveId] = useState(INITIAL_THREADS[0].id);
  const [draft, setDraft] = useState("");
  const [showKeepsakesOnly, setShowKeepsakesOnly] = useState(false);

  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [roomMode, setRoomMode] = useState("cinema");

  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const chatStageRef = useRef(null);

  const peopleThreads = useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    return threads.filter((item) => {
      if (item.group === "rooms" || item.group === "groups") return false;
      if (groupFilter !== "all" && item.group !== groupFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q);
    });
  }, [threads, groupFilter, peopleQuery]);

  const roomThreads = useMemo(
    () => threads.filter((item) => item.group === "rooms"),
    [threads]
  );

  const groupThreads = useMemo(
    () => threads.filter((item) => item.group === "groups"),
    [threads]
  );

  const activeThread =
    threads.find((item) => item.id === activeId) || threads[0];

  const keepsakeCount = useMemo(
    () => activeThread.messages.filter((m) => m.keepsake).length,
    [activeThread]
  );

  const shownMessages = useMemo(
    () =>
      showKeepsakesOnly
        ? activeThread.messages.filter((m) => m.keepsake)
        : activeThread.messages,
    [activeThread, showKeepsakesOnly]
  );

  function selectThread(id) {
    setActiveId(id);
    setShowKeepsakesOnly(false);
    setThreads((all) =>
      all.map((item) => (item.id === id ? { ...item, unread: 0 } : item))
    );
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      chatStageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function appendMessage(message) {
    setThreads((all) =>
      all.map((item) =>
        item.id === activeThread.id
          ? { ...item, messages: [...item.messages, message] }
          : item
      )
    );
  }

  function handleSendText(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    setShowKeepsakesOnly(false);
    appendMessage({
      id: makeId("msg"),
      type: "text",
      from: "me",
      sender: "Demo",
      time: t("living.justNow"),
      body: draft.trim(),
      keepsake: false,
    });
    setDraft("");
  }

  function handleSendRoomMessage(body) {
    appendMessage({
      id: makeId("rmsg"),
      type: "text",
      from: "me",
      sender: "Demo",
      time: t("living.justNow"),
      body,
      keepsake: false,
    });
  }

  function handleSendQuickGesture(kind) {
    setShowKeepsakesOnly(false);
    appendMessage({
      id: makeId("bless"),
      type: "blessing",
      from: "me",
      sender: "Demo",
      time: t("living.justNow"),
      kind,
    });
    toast.success(
      t(`living.gestures.${kind}Sent`, { name: activeThread.shortName })
    );
  }

  function toggleKeepsake(messageId) {
    setThreads((all) =>
      all.map((item) =>
        item.id === activeThread.id
          ? {
              ...item,
              messages: item.messages.map((m) =>
                m.id === messageId ? { ...m, keepsake: !m.keepsake } : m
              ),
            }
          : item
      )
    );
    toast.success(t("living.keepsakeUpdated"));
  }

  function handleCreateRoom(event) {
    event.preventDefault();
    if (!roomName.trim()) return;
    const id = makeId("room");
    const newRoom = {
      id,
      group: "rooms",
      isRoom: true,
      roomMode,
      videoId: "PM79Epw_cp8",
      name: roomName.trim(),
      shortName: roomName.trim().split(" ")[0],
      relationKey:
        roomMode === "cinema"
          ? "living.relations.cinemaRoom"
          : "living.relations.voiceRoom",
      avatar:
        roomMode === "cinema"
          ? "/images/editorial/festival-lights.jpg"
          : "/images/editorial/multigen-garden.avif",
      unread: 0,
      messages: [
        {
          id: makeId("init"),
          type: "text",
          from: "me",
          sender: "Demo",
          time: t("living.justNow"),
          body: t("living.rooms.roomStartedMessage"),
          keepsake: false,
        },
      ],
    };
    setThreads((all) => [newRoom, ...all]);
    setGroupFilter("all");
    setActiveId(id);
    setRoomName("");
    setRoomDialogOpen(false);
    toast.success(t("living.rooms.createdToast"));
  }

  function handleCreateGroup(event) {
    event.preventDefault();
    if (!groupName.trim()) return;
    const id = makeId("group");
    const newGroup = {
      id,
      group: "groups",
      name: groupName.trim(),
      shortName: groupName.trim().split(" ")[0],
      relationKey: "living.relations.groupChat",
      avatar: "/images/editorial/birthday-candles.jpg",
      unread: 0,
      messages: [
        {
          id: makeId("init"),
          type: "text",
          from: "me",
          sender: "Demo",
          time: t("living.justNow"),
          body: t("living.groupsCreate.createdMessage"),
          keepsake: false,
        },
      ],
    };
    setThreads((all) => [newGroup, ...all]);
    setGroupFilter("all");
    setActiveId(id);
    setGroupName("");
    setGroupDialogOpen(false);
    toast.success(t("living.groupsCreate.createdToast"));
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-6xl space-y-5 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {/* 1. TOP STRIP: Live Rooms Box (+Rooms) & Groups Box (+Groups) */}
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
        {/* BOX 1: LIVE ROOMS (Cinema & Voice — Discord-style) */}
        <section className="min-w-0 rounded-2xl border border-emerald-500/25 bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
              <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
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
                aria-label={t("living.rooms.createTitle")}
                className="h-7 rounded-full border-emerald-600/30 bg-emerald-500/10 px-2.5 text-timestamp font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
                onClick={() => setRoomDialogOpen(true)}
              >
                <Plus aria-hidden="true" className="size-3" />
                {t("living.actions.rooms")}
              </Button>
            </div>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {roomThreads.map((room) => {
              const active = room.id === activeThread.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => selectThread(room.id)}
                  className={`flex min-w-48 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-emerald-600/50 bg-emerald-500/12 text-foreground shadow-xs"
                      : "border-border/80 bg-background/60 hover:border-emerald-500/35 hover:bg-emerald-500/5"
                  }`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                    {room.roomMode === "cinema" ? (
                      <Film aria-hidden="true" className="size-4" />
                    ) : (
                      <Radio aria-hidden="true" className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-caption font-semibold text-foreground">
                      {room.name}
                    </p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">
                      {t(room.relationKey)}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.65rem] font-semibold text-emerald-700 dark:text-emerald-400">
                    {t("living.rooms.liveBadge")}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BOX 2: GROUPS (Family & Friends Group Chats) */}
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3">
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
                aria-label={t("living.groupsCreate.title")}
                className="h-7 rounded-full px-2.5 text-timestamp font-semibold"
                onClick={() => setGroupDialogOpen(true)}
              >
                <Plus aria-hidden="true" className="size-3" />
                {t("living.actions.groups")}
              </Button>
            </div>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {groupThreads.map((grp) => {
              const active = grp.id === activeThread.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => selectThread(grp.id)}
                  className={`flex min-w-48 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-primary/45 bg-primary-soft/75 text-foreground shadow-xs"
                      : "border-border/80 bg-background/60 hover:border-primary/35 hover:bg-primary-soft/30"
                  }`}
                >
                  <div className="relative size-8 shrink-0 overflow-hidden rounded-lg border border-border">
                    <Image
                      src={grp.avatar}
                      alt={grp.name}
                      fill
                      sizes="32px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-caption font-semibold text-foreground">
                      {grp.name}
                    </p>
                    <p className="truncate text-[0.68rem] text-muted-foreground">
                      {t(grp.relationKey)}
                    </p>
                  </div>
                  {grp.unread > 0 && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
                      {grp.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* 2. MAIN SPLIT: Left Chat / Live Room Stage + Right Scalable Chat Profiles Sidebar */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div ref={chatStageRef} className="min-w-0 scroll-mt-20">
          {activeThread.isRoom ? (
            <LiveRoomStage
              key={activeThread.id}
              room={activeThread}
              overlayOpen={roomDialogOpen || groupDialogOpen}
              onSendMessage={handleSendRoomMessage}
            />
          ) : (
            <section className="flex min-h-[30rem] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="relative size-10 overflow-hidden rounded-full border border-border">
                <Image
                  src={activeThread.avatar}
                  alt={activeThread.name}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
              <div>
                <h2 className="text-nav font-semibold text-foreground">
                  {activeThread.name}
                </h2>
                <p className="text-timestamp text-muted-foreground">
                  {t(activeThread.relationKey)}
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant={showKeepsakesOnly ? "secondary" : "outline"}
              className="h-9 rounded-xl text-caption"
              onClick={() => setShowKeepsakesOnly((v) => !v)}
            >
              <Bookmark className="size-3.5 text-brand-accent-foreground" />
              {t("living.keepsakesCount", { count: keepsakeCount })}
            </Button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto bg-background/45 p-5">
            {shownMessages.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-surface p-8 text-center text-caption text-muted-foreground">
                {t("living.noKeepsakes")}
              </div>
            ) : (
              shownMessages.map((msg) => {
                if (msg.type === "blessing") {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <span className="inline-flex items-center gap-2 rounded-full border border-brand-accent/35 bg-brand-accent-soft/80 px-4 py-1.5 text-caption font-medium text-foreground">
                        {msg.kind === "blessing" ? (
                          <Sparkles
                            aria-hidden="true"
                            className="size-3.5 text-brand-accent-foreground"
                          />
                        ) : (
                          <Heart
                            aria-hidden="true"
                            className="size-3.5 fill-rose-500 text-rose-500"
                          />
                        )}
                        {t(`living.gestures.${msg.kind}Line`, {
                          sender: msg.sender,
                        })}
                        <span className="text-timestamp text-muted-foreground">
                          · {msg.time}
                        </span>
                      </span>
                    </div>
                  );
                }

                const mine = msg.from === "me";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <article
                      className={`group max-w-full rounded-2xl border px-4 py-3 shadow-[0_1px_2px_rgba(38,33,42,0.04)] sm:max-w-lg ${
                        mine
                          ? "border-primary/20 bg-primary-soft/65 text-foreground"
                          : "border-border bg-surface text-foreground"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-timestamp font-semibold text-foreground/80">
                          {msg.sender}
                        </span>
                        <span className="text-[0.7rem] text-muted-foreground">
                          {msg.time}
                        </span>
                      </div>
                      <p className="mt-1.5 text-body leading-relaxed">
                        {msg.body}
                      </p>
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleKeepsake(msg.id)}
                          className={`inline-flex items-center gap-1 text-[0.7rem] font-medium transition-opacity ${
                            msg.keepsake
                              ? "text-brand-accent-foreground opacity-100"
                              : "text-muted-foreground opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                          }`}
                        >
                          {msg.keepsake ? (
                            <BookmarkCheck aria-hidden="true" className="size-3" />
                          ) : (
                            <Bookmark aria-hidden="true" className="size-3" />
                          )}
                          {msg.keepsake
                            ? t("living.savedKeepsake")
                            : t("living.saveKeepsake")}
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })
            )}
          </div>

          <footer className="border-t border-border/80 bg-surface p-4">
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-full px-3 text-timestamp"
                onClick={() => handleSendQuickGesture("blessing")}
              >
                <Sparkles
                  aria-hidden="true"
                  className="size-3.5 text-brand-accent-foreground"
                />
                {t("living.gestures.sendBlessing")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-full px-3 text-timestamp"
                onClick={() => handleSendQuickGesture("thinking")}
              >
                <Heart aria-hidden="true" className="size-3.5 text-rose-500" />
                {t("living.gestures.sendThinking")}
              </Button>
            </div>

            <form onSubmit={handleSendText} className="flex items-center gap-2">
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t("living.inputPlaceholder", {
                  name: activeThread.shortName,
                })}
                className="h-11 flex-1 rounded-xl bg-secondary-surface/70"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!draft.trim()}
                className="size-11 shrink-0 rounded-xl"
                aria-label={t("living.send")}
              >
                <SendHorizontal aria-hidden="true" className="size-4" />
              </Button>
            </form>
          </footer>
        </section>
          )}
        </div>

        {/* RIGHT SIDEBAR: Scalable Scrollable Chat Profiles (Everyone · Family · Friends + Search) */}
        <aside className="flex min-w-0 max-h-[34rem] flex-col rounded-2xl border border-border bg-surface p-4 shadow-xs lg:sticky lg:top-20">
          <div className="flex flex-wrap items-center gap-1 pb-2.5">
            {["all", "family", "friends"].map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={groupFilter === key ? "default" : "ghost"}
                className="h-7 rounded-full px-2.5 text-timestamp"
                onClick={() => setGroupFilter(key)}
              >
                {t(`living.groups.${key}`)}
              </Button>
            ))}
          </div>

          <label className="relative mb-3 block">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-2.5 size-3.5 text-muted-foreground"
            />
            <Input
              value={peopleQuery}
              onChange={(e) => setPeopleQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchConversations")}
              className="h-8 rounded-full bg-secondary-surface/80 pl-8 text-timestamp"
            />
          </label>

          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {peopleThreads.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/80 bg-background/50 p-4 text-center text-timestamp text-muted-foreground">
                {t("noMatches")}
              </p>
            ) : (
              peopleThreads.map((person) => {
                const active = person.id === activeThread.id;
                const lastMsg = person.messages.at(-1);
                const previewText =
                  lastMsg?.type === "blessing"
                    ? t(`living.gestures.${lastMsg.kind}Line`, { sender: lastMsg.sender })
                    : lastMsg?.body || t(person.relationKey);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => selectThread(person.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "border-primary/40 bg-primary-soft/75 shadow-xs"
                        : "border-transparent hover:bg-secondary-surface/75"
                    }`}
                  >
                    <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-border">
                      <Image
                        src={person.avatar}
                        alt={person.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-caption font-semibold text-foreground">
                          {person.name}
                        </p>
                        {person.unread > 0 && (
                          <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#c49a6c] text-[0.6rem] font-bold text-white">
                            {person.unread}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[0.7rem] text-muted-foreground">
                        {previewText}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {/* + Rooms Dialog (Live Cinema / Voice Room) */}
      <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Film aria-hidden="true" className="size-4 text-primary" />
              {t("living.rooms.createTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("living.rooms.createDesc")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <label className="block text-caption font-medium">
              {t("living.rooms.nameLabel")}
              <Input
                className="mt-1.5"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder={t("living.rooms.namePlaceholder")}
                required
                maxLength={60}
              />
            </label>

            <label className="block text-caption font-medium">
              {t("living.rooms.typeLabel")}
              <Select value={roomMode} onValueChange={setRoomMode}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cinema">
                    {t("living.rooms.modeCinema")}
                  </SelectItem>
                  <SelectItem value="voice">
                    {t("living.rooms.modeVoice")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoomDialogOpen(false)}
              >
                {t("living.cancel")}
              </Button>
              <Button type="submit">{t("living.rooms.startButton")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* + Groups Dialog (Family/Friends Group Chat) */}
      <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users aria-hidden="true" className="size-4 text-primary" />
              {t("living.groupsCreate.title")}
            </DialogTitle>
            <DialogDescription>
              {t("living.groupsCreate.desc")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateGroup} className="space-y-4">
            <label className="block text-caption font-medium">
              {t("living.groupsCreate.nameLabel")}
              <Input
                className="mt-1.5"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder={t("living.groupsCreate.namePlaceholder")}
                required
                maxLength={60}
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setGroupDialogOpen(false)}
              >
                {t("living.cancel")}
              </Button>
              <Button type="submit">
                {t("living.groupsCreate.createButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
