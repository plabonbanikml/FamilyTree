"use client";

import { useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MoreHorizontal,
  PartyPopper,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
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
import {
  AUTHOR_METADATA,
  POST_PHOTO_OVERRIDES,
} from "@/features/social-feed/data/verifiedCircle";

const REACTIONS = [
  { key: "love", icon: Heart, activeClass: "text-rose-600 bg-rose-500/12" },
  { key: "celebrate", icon: PartyPopper, activeClass: "text-amber-700 bg-amber-500/15" },
  { key: "bless", icon: Sparkles, activeClass: "text-primary bg-primary-soft" },
];

export function PostCard({
  post,
  currentUser,
  shareCount,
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
  const [reaction, setReaction] = useState(null);

  const ownPost = post.author.id === currentUser.id;
  const timestamp = new Date(post.createdAt);
  const authorMeta = AUTHOR_METADATA[post.author.id];

  const rawImages = post.images?.length
    ? post.images
    : post.image
      ? [post.image]
      : [];
  const overridePhoto = POST_PHOTO_OVERRIDES[post.id];
  const images =
    overridePhoto && rawImages.length === 1 && rawImages[0].src.startsWith("data:image/svg")
      ? [{ ...rawImages[0], src: overridePhoto }]
      : rawImages;

  const originalImages = post.original?.images?.length
    ? post.original.images
    : post.original?.image
      ? [post.original.image]
      : [];
  const visibleText = post.content || "";
  const baseReactions = post.id === "post-2" ? 7 : post.id === "post-1" ? 4 : 0;
  const reactionTotal = baseReactions + (reaction ? 1 : 0);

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
        className={`grid ${columns} gap-1.5 overflow-hidden rounded-xl bg-muted ${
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
              unoptimized={
                image.src.startsWith("data:") || image.src.startsWith("blob:")
              }
              sizes="(max-width: 768px) 100vw, 680px"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
            {index === 4 && list.length > 5 && (
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/60 text-section font-semibold text-background">
                +{list.length - 5}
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
        {authorMeta?.avatar ? (
          <div className="relative size-11 shrink-0 overflow-hidden rounded-full border border-border">
            <Image
              src={authorMeta.avatar}
              alt={post.author.name}
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
        ) : (
          <FeedAvatar person={post.author} className="size-11" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate font-semibold" lang="en">
              {post.author.name}
            </p>
            <VerifiedBadge tier={post.author.badge || authorMeta?.badge} />
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-timestamp text-muted-foreground">
            <time dateTime={post.createdAt}>
              {format.dateTime(timestamp, "short")} ·{" "}
              {format.dateTime(timestamp, "time")}
            </time>
            {post.updatedAt && <span>· {t("edited")}</span>}
            {post.kind === "share" && <span>· {t("sharedToProfile")}</span>}
            <span>
              ·{" "}
              {post.scope === "verifiedCircle"
                ? t("scopes.verifiedCircle")
                : t("familyOnly")}
            </span>
          </p>
        </div>

        {ownPost && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t("editPost")}
              title={t("editPost")}
              onClick={() => {
                setDraft(post.content);
                setEditing(true);
              }}
            >
              <MoreHorizontal aria-hidden="true" className="size-5" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t("delete")}
                  title={t("delete")}
                >
                  <X aria-hidden="true" className="size-4" />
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
                    className={buttonVariants({ variant: "destructive" })}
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
                disabled={!draft.trim() && !images.length && post.kind !== "share"}
              >
                {t("save")}
              </Button>
              <Button
                type="button"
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
                className={`whitespace-pre-wrap break-words text-body leading-relaxed ${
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

        {post.kind === "share" && (
          <div className="space-y-3 rounded-xl border bg-muted/40 p-3 sm:p-4">
            <p className="text-caption font-medium text-muted-foreground">
              {t("originalPost")}
            </p>
            <div className="flex items-center gap-2">
              <FeedAvatar person={post.original.author} className="size-8" />
              <div>
                <p className="text-nav font-semibold" lang="en">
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
                className="whitespace-pre-wrap break-words text-body"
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
          <Heart aria-hidden="true" className="size-3.5 fill-rose-500 text-rose-500" />
          {format.number(reactionTotal)}
        </span>
        <div className="flex items-center gap-3">
          <span>
            <MessageCircle aria-hidden="true" className="mr-1 inline size-3.5" />
            {t("commentCount", { count: post.comments.length })}
          </span>
          <span>
            <Share2 aria-hidden="true" className="mr-1 inline size-3.5" />
            {t("shareCount", { count: shareCount })}
          </span>
        </div>
      </div>

      {/* Reactions + Comment + Share Action Row */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 sm:px-5">
        <div className="flex items-center gap-1">
          {REACTIONS.map(({ key, icon: Icon, activeClass }) => {
            const selected = reaction === key;
            return (
              <Button
                key={key}
                type="button"
                size="sm"
                variant="ghost"
                aria-label={t(`reactions.${key}`)}
                aria-pressed={selected}
                onClick={() => setReaction(selected ? null : key)}
                className={`h-9 rounded-lg px-2.5 text-caption ${
                  selected ? activeClass : "text-muted-foreground"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`size-4 ${selected && key === "love" ? "fill-current" : ""}`}
                />
                <span className="hidden sm:inline">{t(`reactions.${key}`)}</span>
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto h-9 shrink-0 rounded-lg whitespace-nowrap"
          aria-expanded={showComments}
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          {t("comment")}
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
