"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  BellOff,
  Bookmark,
  Heart,
  Pin,
  SendHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { threadDisplayAvatar } from "@/features/messaging/utils/threads";
import { ChatMessageItem } from "@/features/messaging/components/ChatMessageItem";

export function ChatThreadPanel({
  activeThread,
  activeName,
  sessionUserId,
  sessionUserName,
  messagesLoading,
  shownMessages,
  keepsakeCount,
  showKeepsakesOnly,
  onToggleKeepsakesOnly,
  onToggleThreadFlag,
  onSaveEdit,
  onToggleKeepsake,
  onDeleteMessage,
  onSendText,
  onSendQuickGesture,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();

  const [draft, setDraft] = useState("");
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editDraft, setEditDraft] = useState("");

  async function handleFormSubmit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    const ok = await onSendText(body);
    if (ok === false) {
      setDraft(body);
    }
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    const body = editDraft.trim();
    if (!editingMsgId || !body) return;
    const ok = await onSaveEdit(editingMsgId, body);
    if (ok) {
      setEditingMsgId(null);
      setEditDraft("");
    }
  }

  return (
    <section className="flex min-h-[30rem] max-h-[75svh] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <MemberAvatar
            person={{
              name: activeName,
              avatar: threadDisplayAvatar(activeThread, sessionUserId),
            }}
            className="size-10"
            sizes="40px"
          />
          <div className="min-w-0">
            <h2 className="truncate text-nav font-semibold text-foreground">
              {activeName}
            </h2>
            <p className="truncate text-timestamp text-muted-foreground">
              {activeThread.kind === "GROUP"
                ? t("living.directory.membersCount", {
                    count: format.number(
                      (activeThread.participants || []).length
                    ),
                  })
                : activeThread.space?.name || t("living.relations.familyRoom")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="icon"
            variant={activeThread.pinned ? "secondary" : "ghost"}
            className="size-8 rounded-lg"
            aria-label={t(activeThread.pinned ? "unpin" : "pin")}
            title={t(activeThread.pinned ? "unpin" : "pin")}
            onClick={() => onToggleThreadFlag("pinned")}
          >
            <Pin aria-hidden="true" className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant={activeThread.muted ? "secondary" : "ghost"}
            className="size-8 rounded-lg"
            aria-label={t(activeThread.muted ? "unmute" : "mute")}
            title={t(activeThread.muted ? "unmute" : "mute")}
            onClick={() => onToggleThreadFlag("muted")}
          >
            <BellOff aria-hidden="true" className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant={showKeepsakesOnly ? "secondary" : "outline"}
            className="h-8 rounded-xl text-caption"
            onClick={onToggleKeepsakesOnly}
          >
            <Bookmark className="size-3.5 text-brand-accent-foreground" />
            {t("living.keepsakesCount", {
              count: format.number(keepsakeCount),
            })}
          </Button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-background/45 p-4 sm:p-5">
        {messagesLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 w-2/3 animate-pulse rounded-2xl bg-secondary-surface"
              />
            ))}
          </div>
        ) : shownMessages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-caption text-muted-foreground">
            {showKeepsakesOnly
              ? t("living.noKeepsakes")
              : t("living.startSayingHello")}
          </div>
        ) : (
          shownMessages.map((msg) => (
            <ChatMessageItem
              key={msg.id}
              msg={msg}
              sessionUserId={sessionUserId}
              sessionUserName={sessionUserName}
              editingMsgId={editingMsgId}
              editDraft={editDraft}
              onEditDraftChange={setEditDraft}
              onStartEdit={(target) => {
                setEditingMsgId(target.id);
                setEditDraft(target.body || "");
              }}
              onCancelEdit={() => {
                setEditingMsgId(null);
                setEditDraft("");
              }}
              onSaveEdit={handleSaveEdit}
              onToggleKeepsake={onToggleKeepsake}
              onDelete={onDeleteMessage}
            />
          ))
        )}
      </div>

      <footer className="shrink-0 border-t border-border/80 bg-card p-3.5 sm:p-4">
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 rounded-full px-3 text-timestamp"
            onClick={() => onSendQuickGesture("blessing")}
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
            onClick={() => onSendQuickGesture("thinking")}
          >
            <Heart aria-hidden="true" className="size-3.5 text-rose-500" />
            {t("living.gestures.sendThinking")}
          </Button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("living.inputPlaceholder", {
              name: activeName,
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
  );
}
