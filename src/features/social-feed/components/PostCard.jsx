"use client";

import { useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Pencil,
  Repeat2,
  Share2,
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
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { Comments } from "@/features/social-feed/components/Comments";
import { ShareDialog } from "@/features/social-feed/components/ShareDialog";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";

export function PostCard({
  post,
  currentUser,
  shareCount = 0,
  onToggleLike,
  onEdit,
  onDelete,
  onCommentAdd,
  onCommentEdit,
  onCommentDelete,
  onShare,
}) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(null);

  const ownPost = post.author?.id === currentUser?.id;
  const timestamp = new Date(post.createdAt);

  const images = post.images?.length
    ? post.images
    : post.image
      ? [post.image]
      : [];

  const hasOriginal = post.kind === "share" && Boolean(post.original);
  const originalImages = hasOriginal
    ? post.original.images?.length
      ? post.original.images
      : post.original.image
        ? [post.original.image]
        : []
    : [];

  const visibleText = post.content || "";
  const liked = Boolean(post.likedByMe);
  const reactionTotal = Number(post.likeCount || 0);

  function save(event) {
    event.preventDefault();
    if (!draft.trim() && !images.length && post.kind !== "share") return;
    onEdit(post.id, draft);
    setEditing(false);
  }

  function photoGrid(list, prefix) {
    if (!list.length) return null;
    const columns =
      list.length === 1
        ? "grid-cols-1"
        : list.length === 2 || list.length === 4
          ? "grid-cols-2"
          : "grid-cols-3";
    return (
      <div
        className={`grid ${columns} gap-1.5 overflow-hidden rounded-xl bg-secondary-surface ${
          list.length > 1 ? "grid-rows-2" : ""
        }`}
      >
        {list.slice(0, 5).map((image, index) => (
          <button
            key={`${prefix}-${index}`}
            type="button"
            onClick={() => setViewerIndex(index)}
            aria-label={t("openImage", { index: format.number(index + 1) })}
            className={`group relative overflow-hidden focus-visible:outline-2 focus-visible:outline-ring ${
              list.length === 1 ? "aspect-[16/10] w-full" : "min-h-40"
            } ${list.length === 3 && index === 0 ? "row-span-2" : ""}`}
          >
            <Image
              src={image.src}
              alt={image.name || t("postImage")}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 680px"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
            {index === 4 && list.length > 5 && (
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/60 text-section font-semibold text-background">
                +{format.number(list.length - 5)}
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs">
      <header className="flex min-w-0 items-center gap-3 p-4 sm:p-5">
        <FeedAvatar person={post.author} className="size-11" sizes="44px" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate font-semibold text-foreground">
              {post.author.name}
            </p>
            <VerifiedBadge tier={post.author.badge} />
            {post.kind === "share" && !hasOriginal && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[0.68rem] font-medium text-primary">
                <Repeat2 aria-hidden="true" className="size-3" />
                {t("sharedToProfile")}
              </span>
            )}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-timestamp text-muted-foreground">
            <time dateTime={post.createdAt}>
              {format.dateTime(timestamp, "short")} ·{" "}
              {format.dateTime(timestamp, "time")}
            </time>
            {post.updatedAt && <span>· {t("edited")}</span>}
            <span>
              ·{" "}
              {post.scope === "verifiedCircle"
                ? t("scopes.verifiedCircle")
                : t("familyOnly")}
            </span>
          </p>
        </div>

        {ownPost && (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8 rounded-lg"
              aria-label={t("editPost")}
              title={t("editPost")}
              onClick={() => {
                setDraft(post.content);
                setEditing(true);
              }}
            >
              <Pencil aria-hidden="true" className="size-4 text-muted-foreground" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={t("delete")}
                  title={t("delete")}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("deletePostTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("deletePostDescription")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => onDelete(post.id)}
                  >
                    {t("delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </header>

      <div className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
        {editing ? (
          <form onSubmit={save} className="space-y-3">
            <label className="sr-only" htmlFor={`edit-post-${post.id}`}>
              {t("editPost")}
            </label>
            <Textarea
              id={`edit-post-${post.id}`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={!draft.trim() && !images.length && post.kind !== "share"}
              >
                {t("save")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditing(false)}
              >
                {t("cancel")}
              </Button>
            </div>
          </form>
        ) : (
          visibleText && (
            <div>
              <p
                className={`whitespace-pre-wrap break-words text-body leading-relaxed text-foreground ${
                  !expanded ? "line-clamp-6" : ""
                }`}
                lang={post.language}
              >
                {visibleText}
              </p>
              {visibleText.length > 380 && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="mt-1 h-auto p-0"
                  onClick={() => setExpanded(!expanded)}
                >
                  {t(expanded ? "seeLess" : "seeMore")}
                </Button>
              )}
            </div>
          )
        )}

        {photoGrid(images, post.id)}

        {hasOriginal && (
          <div className="space-y-3 rounded-xl border border-border bg-secondary-surface/60 p-3 sm:p-4">
            <p className="text-caption font-medium text-muted-foreground">
              {t("originalPost")}
            </p>
            <div className="flex items-center gap-2">
              <FeedAvatar person={post.original.author} className="size-8" sizes="32px" />
              <div>
                <p className="text-nav font-semibold text-foreground">
                  {post.original.author.name}
                </p>
                <time
                  dateTime={post.original.createdAt}
                  className="text-timestamp text-muted-foreground"
                >
                  {format.dateTime(new Date(post.original.createdAt), "short")}
                </time>
              </div>
            </div>
            {post.original.content && (
              <p
                className="whitespace-pre-wrap break-words text-body text-foreground"
                lang={post.original.language}
              >
                {post.original.content}
              </p>
            )}
            {photoGrid(originalImages, `original-${post.id}`)}
          </div>
        )}
      </div>

      {/* Counts row */}
      <div className="mx-4 flex items-center justify-between border-y border-border/75 py-2 text-caption text-muted-foreground sm:mx-5">
        <span className="inline-flex items-center gap-1.5">
          <Heart
            aria-hidden="true"
            className={`size-3.5 ${
              liked ? "fill-rose-500 text-rose-500" : "text-muted-foreground"
            }`}
          />
          {format.number(reactionTotal)}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <MessageCircle aria-hidden="true" className="size-3.5" />
            {t("commentCount", { count: post.comments.length })}
          </button>
          <span className="inline-flex items-center gap-1">
            <Share2 aria-hidden="true" className="size-3.5" />
            {t("shareCount", { count: shareCount })}
          </span>
        </div>
      </div>

      {/* Action row — keeps Love, Comment, and Share neatly aligned on 390px mobile */}
      <div className="flex items-center justify-between gap-1 px-3 py-1.5 sm:px-5 sm:py-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label={t("reactions.love")}
          aria-pressed={liked}
          onClick={() => onToggleLike?.(post.id)}
          className={`h-9 flex-1 rounded-lg px-2 text-caption whitespace-nowrap sm:flex-none sm:px-3 ${
            liked
              ? "bg-rose-500/12 text-rose-600 dark:text-rose-400"
              : "text-muted-foreground"
          }`}
        >
          <Heart
            aria-hidden="true"
            className={`size-4 ${liked ? "fill-current" : ""}`}
          />
          <span>{t("reactions.love")}</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 flex-1 rounded-lg px-2 text-caption text-muted-foreground whitespace-nowrap sm:ml-auto sm:flex-none sm:px-3"
          aria-expanded={showComments}
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          <span>{t("comment")}</span>
        </Button>

        <ShareDialog post={post} onShare={onShare} />
      </div>

      {showComments && (
        <div className="px-4 pb-4 sm:px-5">
          <Comments
            post={post}
            currentUser={currentUser}
            onAdd={onCommentAdd}
            onEdit={onCommentEdit}
            onDelete={onCommentDelete}
          />
        </div>
      )}

      <Dialog
        open={viewerIndex !== null}
        onOpenChange={(open) => {
          if (!open) setViewerIndex(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="max-w-5xl border-0 bg-foreground/95 p-2 text-background sm:p-4"
        >
          <DialogTitle className="sr-only">{t("imageViewer")}</DialogTitle>
          {viewerIndex !== null && images[viewerIndex] && (
            <div className="relative flex min-h-[60vh] items-center justify-center">
              <Image
                src={images[viewerIndex].src}
                alt={images[viewerIndex].name || t("postImage")}
                fill
                unoptimized
                className="object-contain"
              />
              {images.length > 1 && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={t("previousImage")}
                    onClick={() =>
                      setViewerIndex(
                        (viewerIndex + images.length - 1) % images.length
                      )
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={t("nextImage")}
                    onClick={() =>
                      setViewerIndex((viewerIndex + 1) % images.length)
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                  >
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}
