"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { MessagesSquare } from "lucide-react";
import { ConversationList } from "@/features/messaging/components/ConversationList";
import { ChatPanel } from "@/features/messaging/components/ChatPanel";
import { useMessaging } from "@/features/messaging/context/MessagingContext";
import { CURRENT_CHAT_USER } from "@/mocks/messaging";

export function MessagingPage() {
  const t = useTranslations("Messaging");
  const { conversations, setConversations } = useMessaging();
  const [activeId, setActiveId] = useState("chat-amina");
  const [mobileChat, setMobileChat] = useState(false);
  const activeConversation = conversations.find((chat) => chat.id === activeId);
  const unreadCount = useMemo(() => conversations.reduce((total, chat) => total + chat.unread, 0), [conversations]);

  function updateConversation(id, key, value) {
    if (key === "create") {
      const chat = id;
      setConversations((items) => [chat, ...items]); setActiveId(chat.id); setMobileChat(true); return;
    }
    if (key === "messages" && typeof value === "function") {
      setConversations((items) => items.map((chat) => chat.id === id ? { ...chat, messages: value(chat.messages) } : chat)); return;
    }
    setConversations((items) => items.map((chat) => chat.id === id ? { ...chat, [key]: key === "muted" || key === "pinned" ? !chat[key] : key === "archived" ? true : value, ...(key === "archived" ? { unread: 0 } : {}) } : chat));
    if (key === "archived" && activeId === id) { setActiveId(null); setMobileChat(false); }
  }

  function groupUpdate(id, changes) { setConversations((items) => items.map((chat) => chat.id === id ? { ...chat, ...changes } : chat)); }

  return <main id="main-content" className="flex h-[calc(100dvh-var(--topbar-height)-5.75rem)] min-h-[28rem] min-w-0 flex-col overflow-hidden rounded-xl border bg-card md:h-[calc(100dvh-var(--topbar-height)-2rem)] md:min-h-[32rem]">
    <div className="flex min-h-0 flex-1"><div className={`w-full min-h-0 md:w-[21rem] md:flex-none xl:w-[23rem] ${mobileChat ? "hidden md:flex" : "flex"}`}><ConversationList conversations={conversations} activeId={activeId} onSelect={(id) => { setActiveId(id); setMobileChat(true); groupUpdate(id, { unread: 0 }); }} onUpdate={updateConversation} /></div><div className={`min-h-0 min-w-0 flex-1 ${mobileChat ? "flex" : "hidden md:flex"}`}><ChatPanel key={activeConversation?.id || "empty"} conversation={activeConversation} conversations={conversations} onBack={() => setMobileChat(false)} onConversationUpdate={updateConversation} onGroupUpdate={groupUpdate} /></div></div>
    <div className="sr-only" aria-live="polite">{t("unreadTotal", { count: unreadCount })}</div>
    <div className="pointer-events-none fixed bottom-20 right-4 z-10 hidden rounded-full border bg-card px-3 py-2 text-timestamp text-muted-foreground shadow-sm xl:block"> <MessagesSquare aria-hidden="true" className="mr-1 inline size-3.5" />{t("draftLabel")}: {CURRENT_CHAT_USER.name}</div>
  </main>;
}
