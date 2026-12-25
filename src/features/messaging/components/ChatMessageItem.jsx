"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  Bookmark,
  BookmarkCheck,
  Heart,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function ChatMessageItem({
  msg,
  sessionUserId,
  sessionUserName,
  editingMsgId,
  editDraft,
  onEditDraftChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onToggleKeepsake,
  onDelete,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();

  const senderName = msg.sender?.displayName || sessionUserName || t("you");
  const timeLabel = msg.createdAt
    ? format.dateTime(new Date(msg.createdAt), "time")
    : "";

  if (!msg.deletedAt && (msg.kind === "blessing" || msg.kind === "thinking")) {
    return (
      <div className="flex justify-center">
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-brand-accent/35 bg-brand-accent-soft/80 px-4 py-1.5 text-caption font-medium text-foreground">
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
            sender: senderName,
          })}
          {timeLabel && (
            <span className="text-timestamp text-muted-foreground">
              · {timeLabel}
            </span>
          )}
        </span>
      </div>
    );
  }

  const mine = msg.senderId === sessionUserId;
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <article
        className={`group max-w-[90%] rounded-2xl border px-3.5 py-2.5 shadow-xs sm:max-w-lg ${
          mine
            ? "border-primary/20 bg-primary-soft/65 text-foreground"
            : "border-border bg-surface text-foreground"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <span className="text-timestamp font-semibold text-foreground/85">
            {senderName}
          </span>
          <span className="shrink-0 text-[0.7rem] text-muted-foreground">
            {timeLabel}
            {msg.editedAt && !msg.deletedAt ? ` · ${t("edited")}` : ""}
          </span>
        </div>

        {msg.deletedAt ? (
          <p className="mt-1 text-caption italic text-muted-foreground">
            {t("messageDeleted")}
          </p>
        ) : editingMsgId === msg.id ? (
          <form onSubmit={onSaveEdit} className="mt-2 space-y-2">
            <Textarea
              value={editDraft}
              onChange={(e) => onEditDraftChange(e.target.value)}
              maxLength={4000}
              className="min-h-16 bg-surface"
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!editDraft.trim()}>
                {t("save")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onCancelEdit}
              >
                {t("cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-1 whitespace-pre-wrap break-words text-body leading-relaxed">
            {msg.body}
          </p>
        )}

        {!msg.deletedAt && editingMsgId !== msg.id && (
          <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onToggleKeepsake(msg.id)}
              className={`inline-flex items-center gap-1 text-[0.7rem] font-medium transition-opacity ${
                msg.isKeepsake
                  ? "text-brand-accent-foreground opacity-100"
                  : "text-muted-foreground opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
              }`}
            >
              {msg.isKeepsake ? (
                <BookmarkCheck aria-hidden="true" className="size-3" />
              ) : (
                <Bookmark aria-hidden="true" className="size-3" />
              )}
              {msg.isKeepsake
                ? t("living.savedKeepsake")
                : t("living.saveKeepsake")}
            </button>

            {mine && msg.kind === "text" && (
              <button
                type="button"
                onClick={() => onStartEdit(msg)}
                className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground opacity-75 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                aria-label={t("edit")}
              >
                <Pencil aria-hidden="true" className="size-3" />
              </button>
            )}

            {mine && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[0.7rem] text-destructive opacity-75 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={t("delete")}
                  >
                    <Trash2 aria-hidden="true" className="size-3" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t("living.deleteMessageTitle")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("living.deleteMessageDescription")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => onDelete(msg.id)}
                    >
                      {t("delete")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
