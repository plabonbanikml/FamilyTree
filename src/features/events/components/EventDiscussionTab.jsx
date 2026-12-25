"use client";

import { useTranslations } from "next-intl";
import { Pencil, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function EventDiscussionTab({
  comments,
  meId,
  intlLocale,
  comment,
  onCommentChange,
  onAddComment,
  editingCommentId,
  onEditingCommentIdChange,
  editingCommentText,
  onEditingCommentTextChange,
  onSaveCommentEdit,
  onDeleteComment,
}) {
  const t = useTranslations("Events");

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-5 shadow-2xs">
      <h2 className="text-card-heading font-semibold text-foreground">
        {t("eventDiscussion")}
      </h2>
      <ul className="mt-4 space-y-3">
        {comments.map((item) => {
          const isMine = item.authorId === meId;
          const isEditing = editingCommentId === item.id;
          return (
            <li
              key={item.id}
              className="rounded-xl border border-border bg-secondary-surface/50 p-3.5"
            >
              <p className="text-xs font-bold text-foreground">
                {isMine ? t("you") : item.authorName || t("familyMember")}
              </p>
              {isEditing ? (
                <div className="mt-2 flex gap-2">
                  <Input
                    value={editingCommentText}
                    onChange={(e) => onEditingCommentTextChange(e.target.value)}
                    className="h-8 rounded-lg text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onSaveCommentEdit(item.id)}
                    className="h-8 rounded-lg text-xs"
                  >
                    {t("save")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => onEditingCommentIdChange(null)}
                    className="h-8 rounded-lg text-xs"
                  >
                    {t("cancel")}
                  </Button>
                </div>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                  {item.text}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between gap-2">
                <time className="text-[11px] text-muted-foreground">
                  {new Intl.DateTimeFormat(intlLocale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(item.time))}
                </time>
                {isMine && !isEditing && (
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        onEditingCommentIdChange(item.id);
                        onEditingCommentTextChange(item.text);
                      }}
                      className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                    >
                      <Pencil className="size-3" />
                      {t("edit")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onDeleteComment(item.id)}
                      className="h-7 gap-1 rounded-lg px-2 text-[11px] text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3" />
                      {t("delete")}
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={onAddComment} className="mt-4 flex gap-2">
        <Label htmlFor="event-comment-input" className="sr-only">
          {t("commentPlaceholder")}
        </Label>
        <Textarea
          id="event-comment-input"
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          placeholder={t("commentPlaceholder")}
          className="min-h-11 rounded-xl text-xs"
        />
        <Button
          type="submit"
          size="icon"
          className="shrink-0 rounded-xl"
          aria-label={t("sendComment")}
        >
          <Send aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </section>
  );
}
