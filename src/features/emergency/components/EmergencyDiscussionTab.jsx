"use client";

import { useTranslations } from "next-intl";
import { Pencil, Send, Trash2 } from "lucide-react";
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

export function EmergencyDiscussionTab({
  comments,
  currentUserId,
  busy,
  commentText,
  onCommentTextChange,
  editingCommentId,
  onEditingCommentIdChange,
  editCommentText,
  onEditCommentTextChange,
  onPatchAlert,
  fmt,
}) {
  const t = useTranslations("EmergencyFeed");

  return (
    <div className="space-y-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!commentText.trim()) return;
          const ok = await onPatchAlert({
            action: "addComment",
            text: commentText.trim(),
          });
          if (ok) onCommentTextChange("");
        }}
        className="flex gap-2 rounded-2xl border border-border bg-card p-3 shadow-xs"
      >
        <Textarea
          value={commentText}
          onChange={(e) => onCommentTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!busy && commentText.trim()) e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={t("commentPlaceholder")}
          aria-label={t("commentPlaceholder")}
          className="min-h-12 flex-1"
        />
        <Button
          type="submit"
          size="icon"
          disabled={busy || !commentText.trim()}
          aria-label={t("postComment")}
          title={t("postComment")}
        >
          <Send aria-hidden="true" className="size-4" />
          <span className="sr-only">{t("postComment")}</span>
        </Button>
      </form>

      {comments.map((item) => (
        <article
          key={item.id}
          className="rounded-2xl border border-border bg-card p-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-caption font-semibold text-foreground">
              {item.authorName}
            </p>
            <time className="text-timestamp text-muted-foreground">
              {fmt(item.time)}
            </time>
          </div>
          {editingCommentId === item.id ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editCommentText.trim()) return;
                const ok = await onPatchAlert({
                  action: "editComment",
                  commentId: item.id,
                  text: editCommentText.trim(),
                });
                if (ok) onEditingCommentIdChange(null);
              }}
              className="mt-2 space-y-2"
            >
              <Textarea
                value={editCommentText}
                onChange={(e) => onEditCommentTextChange(e.target.value)}
                className="min-h-16"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  size="sm"
                  disabled={busy || !editCommentText.trim()}
                >
                  {t("confirm")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onEditingCommentIdChange(null)}
                >
                  {t("cancel")}
                </Button>
              </div>
            </form>
          ) : (
            <p className="mt-1.5 text-body text-foreground">{item.text}</p>
          )}

          {item.authorId === currentUserId && editingCommentId !== item.id && (
            <div className="mt-2 flex gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-timestamp"
                onClick={() => {
                  onEditingCommentIdChange(item.id);
                  onEditCommentTextChange(item.text);
                }}
              >
                <Pencil aria-hidden="true" className="size-3" />
                {t("edit")}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-timestamp text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 aria-hidden="true" className="size-3" />
                    {t("delete")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("deleteCommentTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("deleteCommentDescription")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() =>
                        onPatchAlert({
                          action: "deleteComment",
                          commentId: item.id,
                        })
                      }
                    >
                      {t("delete")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
