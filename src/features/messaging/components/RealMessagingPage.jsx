"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Archive, ArrowLeft, BellOff, MessageCircleMore, MessageSquarePlus, MoreHorizontal, Pin, RefreshCw, Search, SendHorizontal, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChatAvatar } from "./ChatPrimitives";
import { NewConversationDialog } from "./NewConversationDialog";
import { messagingRequest, messagingMutation, notifyMessageChange } from "../client";

function displayName(thread, userId, fallback) {
  if (thread.kind === "GROUP") return thread.title;
  return thread.participants.find((member) => member.userId !== userId)?.displayName || fallback;
}

function initials(value) {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
}

function language(value) { return /[\u0980-\u09ff]/.test(value || "") ? "bn" : "en"; }

export function RealMessagingPage({ currentUserId }) {
  const t = useTranslations("MessagingReal");
  const format = useFormatter();
  const locale = useLocale();
  const endRef = useRef(null);
  const [threads, setThreads] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [mobileChat, setMobileChat] = useState(false);
  const [dialogMode, setDialogMode] = useState(null);
  const [groupInfo, setGroupInfo] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editBody, setEditBody] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const lastMessageId = detail?.messages.at(-1)?.id;

  const refreshList = useCallback(async () => {
    const [conversations, contacts] = await Promise.all([
      messagingRequest("/api/messages/threads"), messagingRequest("/api/messages/contacts"),
    ]);
    setThreads(conversations.items);
    setSpaces(contacts.spaces);
    setError("");
  }, []);

  const refreshDetail = useCallback(async (id) => {
    const result = await messagingRequest("/api/messages/threads/" + encodeURIComponent(id));
    setDetail((current) => {
      if (!current || current.thread.id !== id) return result;
      const messages = new Map(current.messages.map((message) => [message.id, message]));
      result.messages.forEach((message) => messages.set(message.id, message));
      return { ...result,
        messages: [...messages.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id.localeCompare(b.id)),
        hasMore: current.messages.length > result.messages.length ? current.hasMore : result.hasMore };
    });
    return result;
  }, []);

  useEffect(() => {
    let live = true;
    Promise.all([messagingRequest("/api/messages/threads"), messagingRequest("/api/messages/contacts")])
      .then(([conversations, contacts]) => { if (live) { setThreads(conversations.items); setSpaces(contacts.spaces); setError(""); } })
      .catch(() => { if (live) setError("unavailable"); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let live = true;
    messagingRequest("/api/messages/threads/" + encodeURIComponent(activeId))
      .then(async (result) => {
        if (!live) return;
        setDetail(result);
        const upToId = result.messages.at(-1)?.id;
        if (upToId) {
          await messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId) + "/read", "POST", { upToId });
          notifyMessageChange();
        }
        if (live) await refreshList();
      })
      .catch(() => { if (live) setActionError("unavailable"); })
      .finally(() => { if (live) setThreadLoading(false); });
    return () => { live = false; };
  }, [activeId, refreshList]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void refreshList().catch(() => {});
      if (activeId) void refreshDetail(activeId).then((result) => {
        const upToId = result.messages.at(-1)?.id;
        return upToId ? messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId) + "/read", "POST", { upToId }) : null;
      }).catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activeId, refreshDetail, refreshList]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [activeId, lastMessageId]);

  const visible = useMemo(() => threads.filter((thread) => {
    const name = displayName(thread, currentUserId, t("formerMember"));
    const matches = (name + " " + thread.space.name).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    if (!matches) return false;
    if (filter === "archived") return thread.archived;
    if (thread.archived) return false;
    return filter === "all" || (filter === "unread" && thread.unreadCount > 0) || (filter === "groups" && thread.kind === "GROUP");
  }), [threads, currentUserId, query, filter, t]);
  const unreadTotal = threads.reduce((sum, item) => sum + item.unreadCount, 0);
  const active = detail?.thread || threads.find((thread) => thread.id === activeId);
  const activeName = active ? displayName(active, currentUserId, t("formerMember")) : "";

  async function run(operation, { reload = true } = {}) {
    setBusy(true); setActionError("");
    try {
      const result = await operation();
      notifyMessageChange();
      if (reload) { await refreshList(); if (activeId) await refreshDetail(activeId); }
      return result;
    } catch { setActionError("saveFailed"); return null; }
    finally { setBusy(false); }
  }

  async function createThread(input) {
    const result = await run(() => messagingMutation("/api/messages/threads", "POST", input), { reload: false });
    if (!result) return false;
    await refreshList().catch(() => setError("unavailable"));
    setDetail(null); setThreadLoading(true); setActiveId(result.id); setMobileChat(true); setDraft("");
    return true;
  }

  async function updateThread(changes) {
    if (!activeId) return;
    const result = await run(() => messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId), "PATCH", changes));
    if (result && changes.archived === true) { setDetail(null); setActiveId(null); setMobileChat(false); }
  }

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || body.length > 4000) { setActionError("invalidMessage"); return; }
    const result = await run(() => messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId) + "/messages", "POST", { body }));
    if (result) setDraft("");
  }

  async function saveEdit(event) {
    event.preventDefault();
    const body = editBody.trim();
    if (!body || body.length > 4000) { setActionError("invalidMessage"); return; }
    const result = await run(() => messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId) + "/messages/" + encodeURIComponent(editingId), "PATCH", { body }));
    if (result) { setEditingId(null); setEditBody(""); }
  }

  async function loadEarlier() {
    const oldest = detail?.messages[0];
    if (!oldest || !detail.hasMore) return;
    setBusy(true); setActionError("");
    try {
      const earlier = await messagingRequest("/api/messages/threads/" + encodeURIComponent(activeId) + "?before=" + encodeURIComponent(oldest.id));
      setDetail((current) => current && current.thread.id === activeId
        ? { ...current, messages: [...earlier.messages, ...current.messages], hasMore: earlier.hasMore } : current);
    } catch { setActionError("unavailable"); }
    finally { setBusy(false); }
  }

  return <main id="main-content" className="min-w-0 space-y-5 pb-4">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-caption font-semibold text-brand-accent-foreground">{t("privateLabel")}</p>
      <h1 className="mt-1 text-page font-bold">{t("title")}</h1><p className="mt-2 text-body text-muted-foreground">{t("description")}</p></div>
      <span className="rounded-full bg-primary-soft px-3 py-1.5 text-caption font-semibold text-primary" aria-live="polite">{t("unreadCount", { count: unreadTotal })}</span></header>
    {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive bg-card p-4 text-caption text-destructive"><span>{t(error)}</span><Button variant="outline" size="sm" onClick={() => void refreshList()}>{t("retry")}</Button></div>}
    <div className="flex h-[calc(100dvh-var(--topbar-height)-11.5rem)] min-h-[34rem] overflow-hidden rounded-xl border bg-card shadow-sm md:h-[calc(100dvh-var(--topbar-height)-11rem)]">
      <section aria-label={t("title")} className={(mobileChat ? "hidden md:flex " : "flex ") + "w-full min-w-0 flex-col border-r md:w-80 md:shrink-0 xl:w-96"}>
        <div className="space-y-4 border-b p-4"><div className="flex items-center justify-between gap-2"><h2 className="text-section font-semibold">{t("title")}</h2>
          <div className="flex gap-1"><Button type="button" size="icon" variant="ghost" aria-label={t("newChat")} title={t("newChat")} onClick={() => setDialogMode("DIRECT")}><MessageSquarePlus aria-hidden="true" className="size-5" /></Button>
            <Button type="button" size="icon" variant="outline" aria-label={t("newGroup")} title={t("newGroup")} onClick={() => setDialogMode("GROUP")}><UsersRound aria-hidden="true" className="size-5" /></Button></div></div>
          <label className="relative block"><span className="sr-only">{t("search")}</span><Search aria-hidden="true" className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" /></label>
          <div role="group" aria-label={t("title")} className="flex flex-wrap gap-1">{["all", "unread", "groups", "archived"].map((item) => <Button key={item} type="button" size="sm" variant={filter === item ? "secondary" : "ghost"} className="rounded-full" aria-pressed={filter === item} onClick={() => setFilter(item)}>{t(item)}</Button>)}</div></div>
        <div className="min-h-0 flex-1 overflow-y-auto">{loading ? <p role="status" className="p-6 text-caption text-muted-foreground">{t("loading")}</p> : visible.length ? visible.map((thread) => {
          const name = displayName(thread, currentUserId, t("formerMember"));
          const preview = thread.lastMessage?.deletedAt ? t("deletedMessage") : thread.lastMessage?.body || t("emptyChat");
          return <button key={thread.id} type="button" onClick={() => { setDetail(null); setThreadLoading(true); setActiveId(thread.id); setMobileChat(true); setActionError(""); }} aria-current={activeId === thread.id ? "true" : undefined}
            className={(activeId === thread.id ? "bg-primary-soft " : "hover:bg-secondary-surface ") + "flex w-full min-h-20 items-center gap-3 border-b px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring"}>
            <ChatAvatar person={{ initials: initials(name) }} className="size-11 shrink-0" /><span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><span className="truncate text-nav font-semibold" lang={language(name)}>{name}</span><time dateTime={thread.lastMessage?.createdAt || thread.createdAt} className="shrink-0 text-timestamp text-muted-foreground">{format.dateTime(new Date(thread.lastMessage?.createdAt || thread.createdAt), "short")}</time></span>
              <span lang={thread.space.lang} className="mt-0.5 block truncate text-timestamp text-muted-foreground">{thread.space.name}</span><span className="mt-1 flex items-center justify-between gap-2"><span lang={language(preview)} className="min-w-0 truncate text-caption text-muted-foreground">{preview}</span>{thread.unreadCount > 0 && <span className="inline-flex min-w-5 shrink-0 justify-center rounded-full bg-primary px-1.5 py-0.5 text-timestamp font-semibold text-primary-foreground">{format.number(thread.unreadCount)}</span>}</span></span>
          </button>;
        }) : <div className="p-7 text-center"><MessageCircleMore aria-hidden="true" className="mx-auto mb-3 size-8 text-primary" /><h3 className="text-nav font-semibold">{threads.length ? t("noResults") : t("emptyInbox")}</h3><p className="mt-2 text-caption text-muted-foreground">{threads.length ? t("chooseChat") : t("emptyInboxDescription")}</p></div>}</div>
      </section>
      <section aria-label={t("chatArea")} className={(mobileChat ? "flex " : "hidden md:flex ") + "min-w-0 flex-1 flex-col bg-background"}>
        {!activeId ? <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><div className="mb-5 flex size-16 items-center justify-center rounded-xl bg-primary-soft text-primary"><MessageCircleMore aria-hidden="true" className="size-8" /></div><h2 className="text-section font-semibold">{t("emptyInbox")}</h2><p className="mt-2 max-w-sm text-body text-muted-foreground">{t("chooseChat")}</p><Button className="mt-5" onClick={() => setDialogMode("DIRECT")}>{t("newChat")}</Button></div> : <>
          <header className="flex min-h-18 items-center gap-3 border-b bg-card px-3 py-3 sm:px-5"><Button type="button" size="icon" variant="ghost" className="md:hidden" onClick={() => setMobileChat(false)} aria-label={t("back")}><ArrowLeft aria-hidden="true" /></Button>
            <ChatAvatar person={{ initials: initials(activeName) }} className="size-10 shrink-0" /><div className="min-w-0 flex-1"><h2 lang={language(activeName)} className="truncate text-nav font-semibold">{activeName}</h2><p lang={active?.space.lang} className="truncate text-caption text-muted-foreground">{active?.space.name} · {t("participantCount", { count: active?.participants.length || 0 })}</p></div>
            <Button type="button" size="icon" variant="ghost" onClick={() => void refreshDetail(activeId).catch(() => setActionError("unavailable"))} aria-label={t("refresh")}><RefreshCw aria-hidden="true" className="size-4" /></Button>
            <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" size="icon" variant="ghost" aria-label={t("options")}><MoreHorizontal aria-hidden="true" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
              {active?.kind === "GROUP" && <DropdownMenuItem onSelect={() => setGroupInfo(true)}><UsersRound aria-hidden="true" />{t("groupInfo")}</DropdownMenuItem>}
              <DropdownMenuItem onSelect={() => void updateThread({ pinned: !active.pinned })}><Pin aria-hidden="true" />{t(active?.pinned ? "unpin" : "pin")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void updateThread({ muted: !active.muted })}><BellOff aria-hidden="true" />{t(active?.muted ? "unmute" : "mute")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void updateThread({ archived: !active.archived })}><Archive aria-hidden="true" />{t(active?.archived ? "unarchive" : "archive")}</DropdownMenuItem>
            </DropdownMenuContent></DropdownMenu></header>
          {actionError && <div role="alert" className="border-b bg-card px-4 py-2 text-caption text-destructive">{t(actionError)}</div>}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6" aria-live="polite">{threadLoading ? <p role="status" className="text-caption text-muted-foreground">{t("loadingMessages")}</p> : <>
            {detail?.hasMore && <div className="mb-5 text-center"><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void loadEarlier()}>{t("loadEarlier")}</Button></div>}
            {!detail?.messages.length && <p className="mt-12 text-center text-caption text-muted-foreground">{t("emptyChat")}</p>}
            <div className="space-y-4">{detail?.messages.map((message) => {
              const mine = message.senderId === currentUserId;
              const body = message.deletedAt ? t("deletedMessage") : message.body || "";
              return <div key={message.id} className={mine ? "flex justify-end" : "flex justify-start"}><div className={(mine ? "bg-primary-soft " : "border bg-card ") + "group max-w-[88%] rounded-xl px-3 py-2 sm:max-w-[75%]"}>
                {active?.kind === "GROUP" && !mine && <p lang={language(message.sender?.displayName)} className="mb-1 text-caption font-semibold text-primary">{message.sender?.displayName || t("formerMember")}</p>}
                {editingId === message.id ? <form onSubmit={saveEdit} className="space-y-2"><Textarea autoFocus value={editBody} onChange={(event) => setEditBody(event.target.value)} maxLength={4000} aria-label={t("messageLabel")} className="min-h-20" /><div className="flex gap-2"><Button type="submit" size="sm" disabled={busy}>{t("save")}</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>{t("cancel")}</Button></div></form>
                  : <p lang={language(body)} className={(message.deletedAt ? "italic text-muted-foreground " : "") + "whitespace-pre-wrap break-words text-body"}>{body}</p>}
                <div className="mt-1 flex items-center justify-end gap-2 text-timestamp text-muted-foreground"><time dateTime={message.createdAt}>{format.dateTime(new Date(message.createdAt), "time")}</time>{message.editedAt && !message.deletedAt && <span>{t("edited")}</span>}{mine && !message.deletedAt && editingId !== message.id && <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="size-7" aria-label={t("options")}><MoreHorizontal aria-hidden="true" className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => { setEditingId(message.id); setEditBody(message.body); }}>{t("edit")}</DropdownMenuItem><DropdownMenuItem onSelect={() => setDeletingId(message.id)}>{t("delete")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</div>
              </div></div>;
            })}</div><div ref={endRef} /></>}</div>
          <div className="border-t bg-card p-3 sm:p-4"><form onSubmit={send} className="flex items-end gap-2"><label htmlFor="real-message-input" className="sr-only">{t("messageLabel")}</label><Textarea id="real-message-input" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={1} placeholder={t("messagePlaceholder")} disabled={active?.canSend === false} className="max-h-36 min-h-11 flex-1 resize-y" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><Button type="submit" size="icon" className="size-11 shrink-0" disabled={!draft.trim() || busy || active?.canSend === false} aria-label={t("send")}><SendHorizontal aria-hidden="true" className="size-5" /></Button></form><div className="mt-2 flex flex-wrap justify-between gap-2 text-timestamp text-muted-foreground"><span>{t(active?.canSend === false ? "conversationClosed" : "textOnly")}</span><span>{t("messageLength", { count: draft.length, max: 4000 })}</span></div></div>
        </>}
      </section>
    </div>
    <NewConversationDialog open={dialogMode !== null} onOpenChange={(open) => { if (!open) setDialogMode(null); }} mode={dialogMode || "DIRECT"} spaces={spaces} onCreate={createThread} busy={busy} />
    <Dialog open={groupInfo} onOpenChange={setGroupInfo}><DialogContent><DialogHeader><DialogTitle>{t("groupInfo")}</DialogTitle><DialogDescription>{t("groupDescription")}</DialogDescription></DialogHeader><div className="space-y-2">{active?.participants.map((member) => <p key={member.userId} lang={language(member.displayName)} className="rounded-lg border px-3 py-2 text-nav">{member.displayName}</p>)}</div></DialogContent></Dialog>
    <AlertDialog open={deletingId !== null} onOpenChange={(open) => { if (!open) setDeletingId(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle><AlertDialogDescription>{t("deleteDescription")}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{t("cancel")}</AlertDialogCancel><AlertDialogAction onClick={() => { void run(() => messagingMutation("/api/messages/threads/" + encodeURIComponent(activeId) + "/messages/" + encodeURIComponent(deletingId), "DELETE")); setDeletingId(null); }}>{t("delete")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </main>;
}
