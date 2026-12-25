"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ShareDialog({ post, onShare }) {
  const t = useTranslations("SocialFeed");
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState("");

  const source = post.kind === "share" && post.original ? post.original : post;
  const sourceImages = source.images?.length
    ? source.images
    : source.image
      ? [source.image]
      : [];

  function submit(event) {
    event.preventDefault();
    onShare(post, caption);
    setCaption("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t("share")}
          title={t("share")}
          className="h-9 shrink-0 rounded-lg px-2.5 text-caption whitespace-nowrap"
        >
          <Share2 aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{t("share")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("shareTitle")}</DialogTitle>
          <DialogDescription>{t("shareDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2 rounded-xl border border-border bg-secondary-surface p-3 text-caption">
            <div className="flex items-center gap-2">
              <FeedAvatar person={source.author} className="size-8" sizes="32px" />
              <span className="font-semibold text-foreground">
                {source.author.name}
              </span>
            </div>
            <p className="line-clamp-4 whitespace-pre-wrap break-words text-foreground">
              {source.content || t("imagePost")}
            </p>
            {sourceImages.slice(0, 1).map((image) => (
              <div
                key={image.src}
                className="relative h-40 w-full overflow-hidden rounded-lg border border-border"
              >
                <Image
                  src={image.src}
                  alt={image.name || t("postImage")}
                  fill
                  unoptimized
                  sizes="400px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`share-caption-${post.id}`} className="text-sm font-medium">
              {t("captionOptional")}
            </label>
            <Textarea
              id={`share-caption-${post.id}`}
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={1000}
              placeholder={t("captionPlaceholder")}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit">{t("shareToProfile")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
