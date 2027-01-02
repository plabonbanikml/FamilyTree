"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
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
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";

export function Comments({ post, currentUser, onAdd, onEdit, onDelete }) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    onAdd(post.id, draft);
    setDraft("");
  }

  return (
    <section
      aria-label={t("commentsFor", { name: post.author.name })}
      className="space-y-4 border-t border-border pt-4"
    >
      {post.comments.length === 0 && (
        <p className="text-caption text-muted-foreground">{t("noComments")}</p>
      )}
      <ul className="space-y-3">
        {post.comments.map((comment) => (
          <li key={comment.id} className="flex min-w-0 gap-3">
            <FeedAvatar person={comment.author} className="size-8" sizes="32px" />
            <div className="min-w-0 flex-1 rounded-xl bg-secondary-surface px-3 py-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-caption font-semibold text-foreground">
                  {comment.author.name}
                </span>
                <time
                  dateTime={comment.createdAt}
                  className="text-timestamp text-muted-foreground"
                >
                  {format.dateTime(new Date(comment.createdAt), "short")} ·{" "}
                  {format.dateTime(new Date(comment.createdAt), "time")}
                </time>
              </div>
              {editingId === comment.id ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!editDraft.trim()) return;
                    onEdit(post.id, comment.id, editDraft);
                    setEditingId(null);
                  }}
                  className="mt-2 space-y-2"
                >
                  <label className="sr-only" htmlFor={`edit-comment-${comment.id}`}>
                    {t("editComment")}
                  </label>
                  <Textarea
                    id={`edit-comment-${comment.id}`}
                    value={editDraft}
                    onChange={(event) => setEditDraft(event.target.value)}
                    maxLength={1000}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" disabled={!editDraft.trim()}>
                      {t("save")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      {t("cancel")}
                    </Button>
                  </div>
                </form>
              ) : (
                <p
                  className="mt-1 whitespace-pre-wrap break-words text-body text-foreground"
                  lang={comment.language}
                >
                  {comment.content}
                </p>
              )}
              {comment.updatedAt && editingId !== comment.id && (
                <span className="text-timestamp text-muted-foreground">
                  {t("edited")}
                </span>
              )}
              {comment.author.id === currentUser.id && editingId !== comment.id && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-timestamp"
                    onClick={() => {
                      setEditingId(comment.id);
                      setEditDraft(comment.content);
                    }}
                  >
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
                        {t("delete")}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t("deleteCommentTitle")}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t("deleteCommentDescription")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => onDelete(post.id, comment.id)}
                        >
                          {t("delete")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="flex min-w-0 items-end gap-2">
        <label className="sr-only" htmlFor={`comment-${post.id}`}>
          {t("writeComment")}
        </label>
        <Textarea
          id={`comment-${post.id}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit(event);
            }
          }}
          maxLength={1000}
          placeholder={t("commentPlaceholder")}
          className="min-h-11 flex-1 resize-y"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim()}
          aria-label={t("comment")}
          title={t("comment")}
          className="size-11 shrink-0"
        >
          <MessageCircle aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </section>
  );
}
