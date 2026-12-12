"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ImagePlus, Lock, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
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

export function PostComposer({ author, userTier = "blue", onPublish }) {
  const t = useTranslations("SocialFeed");
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [scope, setScope] = useState("family");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  function selectImages(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setError("");
    const invalid = files.find(
      (file) =>
        !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES
    );
    if (invalid) {
      setError(
        !ALLOWED_IMAGE_TYPES.includes(invalid.type)
          ? t("imageTypeError")
          : t("imageSizeError")
      );
      event.target.value = "";
      return;
    }
    setReading(true);
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({ src: reader.result, name: file.name });
            reader.onerror = reject;
            reader.readAsDataURL(file);
          })
      )
    )
      .then((picked) => {
        setImages((current) => [...current, ...picked]);
        setOpen(true);
      })
      .catch(() => setError(t("imageReadError")))
      .finally(() => setReading(false));
    event.target.value = "";
  }

  function submit(event) {
    event.preventDefault();
    if (reading || !canPublishPost(content, images)) return;
    onPublish(content, images, scope);
    setContent("");
    setImages([]);
    setScope("family");
    setError("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="rounded-2xl border border-border bg-card p-3.5 text-card-foreground shadow-xs sm:p-4">
        <div className="flex items-center gap-3">
          <FeedAvatar person={author} />
          <DialogTrigger asChild>
            <button
              type="button"
              className="min-h-11 min-w-0 flex-1 rounded-full bg-secondary-surface px-4 text-left text-nav text-muted-foreground transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("postPlaceholder")}
            </button>
          </DialogTrigger>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-xl"
            aria-label={t("addImage")}
            title={t("addImage")}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" className="size-4 text-emerald-600" />
          </Button>
          <DialogTrigger asChild>
            <Button
              type="button"
              size="icon"
              className="rounded-xl"
              aria-label={t("createPost")}
            >
              <Plus aria-hidden="true" className="size-4" />
            </Button>
          </DialogTrigger>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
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
            <div className="flex items-center gap-3">
              <FeedAvatar person={author} />
              <div>
                <p className="flex items-center gap-1.5 font-semibold" lang="en">
                  {author.name}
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
              <SelectTrigger className="h-9 w-48 text-caption" aria-label={t("audienceLabel")}>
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

          <label className="sr-only" htmlFor="feed-post-content">
            {t("postLabel")}
          </label>
          <Textarea
            id="feed-post-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={t("postPlaceholder")}
            maxLength={2000}
            className="min-h-28 resize-y"
          />

          {images.length > 0 && (
            <div
              className={`grid gap-2 ${
                images.length === 1 ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {images.map((image, index) => (
                <div
                  key={`${image.name}-${index}`}
                  className="relative h-56 overflow-hidden rounded-xl border bg-muted"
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
                    onClick={() =>
                      setImages((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index)
                      )
                    }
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

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus aria-hidden="true" className="size-4 text-emerald-600" />
              {t("addImage")}
            </Button>
            <Button
              type="submit"
              disabled={reading || !canPublishPost(content, images)}
            >
              {reading ? t("readingImage") : t("publish")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
