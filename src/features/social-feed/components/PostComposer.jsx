"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { ImagePlus, Lock, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import {
  ALLOWED_IMAGE_TYPES,
  canPublishPost,
} from "@/features/social-feed/utils/feed";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Base64-encoded JSON body limit on POST /api/social-feed is 2 MB.
const MAX_FEED_IMAGE_BYTES = Math.floor(1.2 * 1024 * 1024);
const MAX_CONTENT_LENGTH = 2000;

export function PostComposer({
  author,
  userTier = "unverified",
  onPublish,
  disabled = false,
}) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();
  const inputRef = useRef(null);
  const submittingRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [scope, setScope] = useState("family");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function selectImages(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setError("");
    const file = files[0];
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError(t("imageTypeError"));
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FEED_IMAGE_BYTES) {
      setError(t("imageSizeError"));
      event.target.value = "";
      return;
    }
    setReading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setImages([{ src: reader.result, name: file.name }]);
      setOpen(true);
      setReading(false);
    };
    reader.onerror = () => {
      setError(t("imageReadError"));
      setReading(false);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function submit(event) {
    event.preventDefault();
    if (disabled || reading || submitting || submittingRef.current || !canPublishPost(content, images)) return;
    submittingRef.current = true;
    setError("");
    setSubmitting(true);
    try {
      const textToSend = content.trim() || t("photoMomentFallback");
      const result = await onPublish(textToSend, images, scope);
      const ok = typeof result === "object" && result !== null ? result.ok !== false : result !== false;
      if (ok) {
        setContent("");
        setImages([]);
        setScope("family");
        setOpen(false);
      } else if (!result?.skipped && result?.message) {
        setError(result.message);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="rounded-2xl border border-border bg-card p-3.5 text-card-foreground shadow-xs sm:p-4">
        <div className="flex items-center gap-3">
          <FeedAvatar person={author} />
          <DialogTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              className="min-h-11 min-w-0 flex-1 rounded-full bg-secondary-surface px-4 text-left text-nav text-muted-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
            >
              <span className="block truncate">{t("postPlaceholder")}</span>
            </button>
          </DialogTrigger>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            className="shrink-0 rounded-xl"
            aria-label={t("addImage")}
            title={t("addImage")}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" className="size-4 text-success" />
          </Button>
          <DialogTrigger asChild>
            <Button
              type="button"
              size="icon"
              disabled={disabled}
              className="shrink-0 rounded-xl"
              aria-label={t("createPost")}
            >
              <Plus aria-hidden="true" className="size-4" />
            </Button>
          </DialogTrigger>
        </div>
        {error && !open && (
          <p role="alert" className="mt-2 text-caption text-destructive">
            {error}
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={selectImages}
        className="sr-only"
        id="feed-image-input"
      />

      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("createPost")}</DialogTitle>
          <DialogDescription>{t("composerAudienceNote")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FeedAvatar person={author} />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-semibold text-foreground">
                  <span className="truncate">{author.name}</span>
                  <VerifiedBadge tier={userTier} />
                </p>
                <p className="text-timestamp text-muted-foreground">
                  {scope === "verifiedCircle"
                    ? t("scopes.verifiedCircle")
                    : t("familyOnly")}
                </p>
              </div>
            </div>

            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger
                className="h-9 w-full text-caption sm:w-52"
                aria-label={t("audienceLabel")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="family">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock aria-hidden="true" className="size-3.5" />
                    {t("familyOnly")}
                  </span>
                </SelectItem>
                <SelectItem value="verifiedCircle">
                  <span className="inline-flex items-center gap-1.5">
                    <Users aria-hidden="true" className="size-3.5" />
                    {t("scopes.verifiedCircle")}
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="sr-only" htmlFor="feed-post-content">
              {t("postLabel")}
            </label>
            <Textarea
              id="feed-post-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t("postPlaceholder")}
              maxLength={MAX_CONTENT_LENGTH}
              className="min-h-28 resize-y"
            />
            <p className="text-right text-[0.72rem] text-muted-foreground">
              {format.number(content.length)} / {format.number(MAX_CONTENT_LENGTH)}
            </p>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              {images.map((image, index) => (
                <div
                  key={`${image.name}-${index}`}
                  className="relative h-56 overflow-hidden rounded-xl border border-border bg-secondary-surface"
                >
                  <Image
                    src={image.src}
                    alt={t("imagePreviewAlt", { name: image.name })}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    onClick={() => setImages([])}
                    aria-label={t("removeImage")}
                    className="absolute right-2 top-2"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="text-caption text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus aria-hidden="true" className="size-4 text-success" />
              {t("addImage")}
            </Button>
            <Button
              type="submit"
              disabled={disabled || reading || submitting || !canPublishPost(content, images)}
            >
              {reading
                ? t("readingImage")
                : submitting
                  ? t("publishing")
                  : t("publish")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
