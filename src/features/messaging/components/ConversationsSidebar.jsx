"use client";

import { useFormatter, useTranslations } from "next-intl";
import { MessageSquarePlus, Pin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import {
  threadDisplayAvatar,
  threadDisplayName,
} from "@/features/messaging/utils/threads";

export function ConversationsSidebar({
  mobileView,
  sessionUserId,
  allContactsCount,
  listFilter,
  onListFilterChange,
  peopleQuery,
  onPeopleQueryChange,
  effectiveLoading,
  totalThreadsCount,
  sidebarThreads,
  activeThreadId,
  onSelectThread,
  onOpenDirectDialog,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();

  return (
    <aside
      className={`flex min-w-0 max-h-[36rem] flex-col rounded-2xl border border-border bg-card p-4 shadow-xs lg:sticky lg:top-20 ${
        mobileView === "list" ? "flex" : "hidden lg:flex"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-caption font-semibold text-foreground">
          {t("conversations")}
        </h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={allContactsCount === 0}
          className="h-7 rounded-full px-2.5 text-timestamp"
          onClick={onOpenDirectDialog}
        >
          <MessageSquarePlus aria-hidden="true" className="size-3" />
          {t("newChat")}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1 pb-2.5">
        {["all", "direct", "groups", "unread"].map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={listFilter === key ? "default" : "ghost"}
            className="h-7 rounded-full px-2.5 text-timestamp"
            onClick={() => onListFilterChange(key)}
          >
            {t(`living.listFilters.${key}`)}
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
          onChange={(e) => onPeopleQueryChange(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchConversations")}
          className="h-8 rounded-full bg-secondary-surface/80 pl-8 text-timestamp"
        />
      </label>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {effectiveLoading && totalThreadsCount === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-secondary-surface"
              />
            ))}
          </div>
        ) : sidebarThreads.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/80 bg-secondary-surface/40 p-4 text-center text-timestamp text-muted-foreground">
            {peopleQuery.trim() || listFilter !== "all"
              ? t("noMatches")
              : t("noChatsYet")}
          </p>
        ) : (
          sidebarThreads.map((item) => {
            const active = item.id === activeThreadId;
            const displayName = threadDisplayName(
              item,
              sessionUserId,
              t("title")
            );
            const lastMsg = item.lastMessage;
            const previewText = lastMsg?.deletedAt
              ? t("messageDeleted")
              : lastMsg?.kind === "blessing" || lastMsg?.kind === "thinking"
                ? t(`living.gestures.${lastMsg.kind}Line`, {
                    sender: lastMsg.sender?.displayName || "",
                  })
                : lastMsg?.body || item.space?.name || "";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectThread(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-primary/40 bg-primary-soft/75 shadow-xs"
                    : "border-transparent hover:bg-secondary-surface/75"
                }`}
              >
                <MemberAvatar
                  person={{
                    name: displayName,
                    avatar: threadDisplayAvatar(item, sessionUserId),
                  }}
                  className="size-10"
                  sizes="40px"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="flex min-w-0 items-center gap-1 truncate text-caption font-semibold text-foreground">
                      {item.pinned && (
                        <Pin
                          aria-hidden="true"
                          className="size-3 shrink-0 text-primary"
                        />
                      )}
                      <span className="truncate">{displayName}</span>
                    </p>
                    {item.unreadCount > 0 && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-[0.65rem] font-bold text-primary-foreground">
                        {format.number(item.unreadCount)}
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
  );
}
