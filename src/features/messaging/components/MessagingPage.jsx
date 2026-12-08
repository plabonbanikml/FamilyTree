"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Bookmark,
  BookmarkCheck,
  Heart,
  Mail,
  MailOpen,
  SendHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
        type: "letter",
        from: "them",
        sender: "Mariam Begum",
        time: "9:20 AM",
        occasionKey: "living.occasions.blessing",
        title: "A prayer for your exam week",
        body: "Whenever you feel tired or anxious, remember that your whole family is proud of your effort—not just the grades. May peace and clarity stay with you.",
        opened: false,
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
    id: "dock-lounge",
    group: "rooms",
    name: "Rahman Family Lounge",
    shortName: "Lounge",
    relationKey: "living.relations.familyRoom",
    avatar: "/images/editorial/festival-lights.jpg",
    unread: 2,
    messages: [
      {
        id: "m-6",
        type: "text",
        from: "them",
        sender: "Amina Rahman",
        time: "10:05 AM",
        body: "Who is bringing sweets for Friday's dinner at Dadi's house?",
        keepsake: false,
      },
      {
        id: "m-7",
        type: "letter",
        from: "them",
        sender: "Tariq Rahman",
        time: "10:12 AM",
        occasionKey: "living.occasions.eid",
        title: "Eid Gathering Plan & Invitation",
        body: "Let's all gather by 10 AM on Eid morning on the rooftop for tea, photos, and stories with the elders.",
        opened: false,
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
  const [activeId, setActiveId] = useState(INITIAL_THREADS[0].id);
  const [draft, setDraft] = useState("");
  const [showKeepsakesOnly, setShowKeepsakesOnly] = useState(false);

  const [letterOpen, setLetterOpen] = useState(false);
  const [letterOccasion, setLetterOccasion] = useState("blessing");
  const [letterTitle, setLetterTitle] = useState("");
  const [letterBody, setLetterBody] = useState("");

  const visibleThreads = useMemo(
    () =>
      groupFilter === "all"
        ? threads
        : threads.filter((item) => item.group === groupFilter),
    [threads, groupFilter]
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

  function handleSendQuickGesture(kind) {
    appendMessage({
      id: makeId("bless"),
      type: "blessing",
      from: "me",
      sender: "Demo",
      time: t("living.justNow"),
      kind,
    });
    toast.success(t(`living.gestures.${kind}Sent`, { name: activeThread.shortName }));
  }

  function handleSendLetter(event) {
    event.preventDefault();
    if (!letterTitle.trim() || !letterBody.trim()) return;
    appendMessage({
      id: makeId("letter"),
      type: "letter",
      from: "me",
      sender: "Demo",
      time: t("living.justNow"),
      occasionKey: `living.occasions.${letterOccasion}`,
      title: letterTitle.trim(),
      body: letterBody.trim(),
      opened: false,
      keepsake: true,
    });
    setLetterTitle("");
    setLetterBody("");
    setLetterOpen(false);
    toast.success(t("living.letterSealedToast"));
  }

  function openSealedLetter(messageId) {
    setThreads((all) =>
      all.map((item) =>
        item.id === activeThread.id
          ? {
              ...item,
              messages: item.messages.map((m) =>
                m.id === messageId ? { ...m, opened: true } : m
              ),
            }
          : item
      )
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

  return (
    <main id="main-content" className="mx-auto max-w-5xl space-y-5 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {/* 1. TOP FAMILY PORTRAIT DOCK (Zero boring left chat list!) */}
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {["all", "family", "rooms", "friends"].map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={groupFilter === key ? "default" : "ghost"}
                className="h-8 rounded-full px-3 text-timestamp"
                onClick={() => setGroupFilter(key)}
              >
                {t(`living.groups.${key}`)}
              </Button>
            ))}
          </div>
          <span className="text-timestamp text-muted-foreground">
            {t("living.dockHint")}
          </span>
        </div>

        <div className="flex items-start gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visibleThreads.map((person) => {
            const active = person.id === activeThread.id;
            const hasUnread = person.unread > 0;
            return (
              <button
                key={person.id}
                type="button"
                onClick={() => selectThread(person.id)}
                className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center"
              >
                <div
                  className={`relative rounded-full p-[2.5px] transition-transform duration-150 ${
                    active
                      ? "scale-105 bg-primary shadow-sm"
                      : hasUnread
                        ? "bg-gradient-to-tr from-[#c49a6c] to-[#67466f]"
                        : "bg-border group-hover:bg-primary/40"
                  }`}
                >
                  <div className="relative size-14 overflow-hidden rounded-full border-2 border-surface bg-muted">
                    <Image
                      src={person.avatar}
                      alt={person.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  {hasUnread && (
                    <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-[#c49a6c] text-[0.65rem] font-bold text-white">
                      {person.unread}
                    </span>
                  )}
                </div>
                <div className="w-full">
                  <p
                    className={`truncate text-caption ${
                      active ? "font-bold text-primary" : "font-medium text-foreground"
                    }`}
                  >
                    {person.shortName}
                  </p>
                  <p className="truncate text-[0.68rem] text-muted-foreground">
                    {t(person.relationKey)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. FULL-WIDTH LIVING LETTERS & CONVERSATION CANVAS */}
      <section className="flex min-h-[30rem] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        {/* Conversation Header */}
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

          <div className="flex flex-wrap items-center gap-2">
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

            <Button
              type="button"
              size="sm"
              className="h-9 rounded-xl text-caption"
              onClick={() => setLetterOpen(true)}
            >
              <Mail aria-hidden="true" className="size-3.5" />
              {t("living.sealLetterButton")}
            </Button>
          </div>
        </header>

        {/* Warm Open Messages Canvas */}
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
                        <Sparkles aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
                      ) : (
                        <Heart aria-hidden="true" className="size-3.5 fill-rose-500 text-rose-500" />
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

              if (msg.type === "letter") {
                return (
                  <div
                    key={msg.id}
                    className={`flex ${msg.from === "me" ? "justify-end" : "justify-start"}`}
                  >
                    <article className="w-full max-w-md overflow-hidden rounded-2xl border border-brand-accent/45 bg-gradient-to-br from-surface via-brand-accent-soft/35 to-primary-soft/25 p-5 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent-soft px-2.5 py-0.5 text-[0.7rem] font-semibold text-brand-accent-foreground">
                          {msg.opened ? (
                            <MailOpen aria-hidden="true" className="size-3" />
                          ) : (
                            <Mail aria-hidden="true" className="size-3" />
                          )}
                          {t(msg.occasionKey)}
                        </span>
                        <span className="text-timestamp text-muted-foreground">
                          {msg.sender} · {msg.time}
                        </span>
                      </div>

                      <h3 className="mt-3 text-card-heading font-semibold text-foreground">
                        {msg.title}
                      </h3>

                      {msg.opened ? (
                        <div className="mt-2.5 space-y-3 border-t border-brand-accent/25 pt-3">
                          <p className="text-body leading-relaxed text-foreground/95">
                            {msg.body}
                          </p>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => toggleKeepsake(msg.id)}
                              className="inline-flex items-center gap-1 text-timestamp font-medium text-brand-accent-foreground hover:underline"
                            >
                              {msg.keepsake ? (
                                <BookmarkCheck aria-hidden="true" className="size-3.5" />
                              ) : (
                                <Bookmark aria-hidden="true" className="size-3.5" />
                              )}
                              {msg.keepsake
                                ? t("living.savedKeepsake")
                                : t("living.saveKeepsake")}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed border-brand-accent/45 bg-surface/80 px-3.5 py-3">
                          <p className="text-caption text-muted-foreground">
                            {t("living.sealedHint")}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            className="shrink-0 rounded-xl"
                            onClick={() => openSealedLetter(msg.id)}
                          >
                            <MailOpen aria-hidden="true" className="size-3.5" />
                            {t("living.openSeal")}
                          </Button>
                        </div>
                      )}
                    </article>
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
                    className={`group max-w-lg rounded-2xl border px-4 py-3 shadow-[0_1px_2px_rgba(38,33,42,0.04)] ${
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
                    <p className="mt-1.5 text-body leading-relaxed">{msg.body}</p>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleKeepsake(msg.id)}
                        className={`inline-flex items-center gap-1 text-[0.7rem] font-medium transition-opacity ${
                          msg.keepsake
                            ? "text-brand-accent-foreground opacity-100"
                            : "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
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

        {/* Warm Composer with 1-Tap Gestures */}
        <footer className="border-t border-border/80 bg-surface p-4">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-full px-3 text-timestamp"
              onClick={() => handleSendQuickGesture("blessing")}
            >
              <Sparkles aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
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
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-full px-3 text-timestamp"
              onClick={() => setLetterOpen(true)}
            >
              <Mail aria-hidden="true" className="size-3.5 text-primary" />
              {t("living.sealLetterButton")}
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
              className="size-11 shrink-0 rounded-xl"
              aria-label={t("living.send")}
            >
              <SendHorizontal aria-hidden="true" className="size-4" />
            </Button>
          </form>
        </footer>
      </section>

      {/* Seal a Living Letter Dialog */}
      <Dialog open={letterOpen} onOpenChange={setLetterOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail aria-hidden="true" className="size-4 text-primary" />
              {t("living.dialogTitle", { name: activeThread.shortName })}
            </DialogTitle>
            <DialogDescription>{t("living.dialogDesc")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendLetter} className="space-y-3.5">
            <label className="block text-caption font-medium">
              {t("living.occasionLabel")}
              <Select value={letterOccasion} onValueChange={setLetterOccasion}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["blessing", "birthday", "eid", "gratitude"].map((key) => (
                    <SelectItem key={key} value={key}>
                      {t(`living.occasions.${key}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <label className="block text-caption font-medium">
              {t("living.letterTitleLabel")}
              <Input
                className="mt-1.5"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder={t("living.letterTitlePlaceholder")}
                required
                maxLength={100}
              />
            </label>

            <label className="block text-caption font-medium">
              {t("living.letterBodyLabel")}
              <Textarea
                className="mt-1.5 min-h-28"
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder={t("living.letterBodyPlaceholder")}
                required
                maxLength={1000}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLetterOpen(false)}
              >
                {t("living.cancel")}
              </Button>
              <Button type="submit">
                <Users aria-hidden="true" className="size-4" />
                {t("living.sealAndSend")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
