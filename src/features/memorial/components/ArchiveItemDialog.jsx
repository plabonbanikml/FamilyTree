"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  FileVideo,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ALLOWED_IMAGE_ACCEPT,
  ALLOWED_VIDEO_ACCEPT,
  DATASET_CATEGORIES,
  MAX_IMAGES_PER_ENTRY,
  MAX_INLINE_PREVIEW_BYTES,
  MAX_MEDIA_BYTES,
  MAX_SUMMARY_CHARS,
  MAX_TITLE_CHARS,
  MAX_VIDEO_PER_ENTRY,
  normalizeEntryMedia,
  todayIso,
} from "@/features/memorial/utils";
import { formatFileBytes, readFileAsDataUrl } from "@/lib/browserFiles";

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `media-${Date.now()}-${Math.random()}`;

export function ArchiveItemDialog({ open, onOpenChange, initialItem, onSave }) {
  const t = useTranslations("Memorial");
  const isEditing = Boolean(initialItem?.id);

  const [category, setCategory] = useState(initialItem?.category || "notes");
  const [title, setTitle] = useState(initialItem?.title || "");
  const [year, setYear] = useState(initialItem?.year ?? "");
  const [summary, setSummary] = useState(initialItem?.summary || "");
  // M2: Strict Opt-In default for every new entry
  const [visibility, setVisibility] = useState(initialItem?.visibility || "private");
  const [allowAi, setAllowAi] = useState(Boolean(initialItem?.allowAi && initialItem?.visibility === "memorial"));
  const [media, setMedia] = useState(() => normalizeEntryMedia(initialItem));
  const [mediaError, setMediaError] = useState("");
  const [readingFiles, setReadingFiles] = useState(false);

  const hasVideo = media.some((entry) => entry.kind === "video");
  const imageCount = media.filter((entry) => entry.kind === "image").length;

  async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (hasVideo) {
      setMediaError(t("dialog.mediaModeConflict"));
      return;
    }

    const slots = MAX_IMAGES_PER_ENTRY - imageCount;
    if (slots <= 0) {
      setMediaError(t("dialog.maxImagesError", { max: MAX_IMAGES_PER_ENTRY }));
      return;
    }

    setReadingFiles(true);
    const added = [];
    let err = "";
    for (const file of files) {
      if (added.length >= slots) {
        err = t("dialog.maxImagesError", { max: MAX_IMAGES_PER_ENTRY });
        break;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        err = t("dialog.fileSizeError", { name: file.name });
        continue;
      }
      const inlineUrl = file.size <= MAX_INLINE_PREVIEW_BYTES ? await readFileAsDataUrl(file) : null;
      added.push({
        id: makeId(),
        kind: "image",
        name: file.name,
        type: file.type,
        size: file.size,
        url: inlineUrl,
      });
    }
    if (added.length) setMedia((prev) => [...prev, ...added]);
    setMediaError(err);
    setReadingFiles(false);
  }

  function handleVideoUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (imageCount > 0) {
      setMediaError(t("dialog.mediaModeConflict"));
      return;
    }
    if (hasVideo && media.length >= MAX_VIDEO_PER_ENTRY) {
      setMediaError(t("dialog.maxVideoError"));
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      setMediaError(t("dialog.fileSizeError", { name: file.name }));
      return;
    }
    setMediaError("");
    // Videos store metadata cleanly in browser preview mode until backend upload storage is wired (Step 2/3).
    setMedia([
      {
        id: makeId(),
        kind: "video",
        name: file.name,
        type: file.type,
        size: file.size,
        url: null,
      },
    ]);
  }

  function removeMedia(id) {
    setMedia((prev) => prev.filter((item) => item.id !== id));
    setMediaError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    onSave({
      id: initialItem?.id || null,
      category,
      title: title.trim(),
      year: String(year || "").trim(),
      summary: summary.trim(),
      visibility,
      allowAi: visibility === "memorial" ? allowAi : false,
      media,
      updatedAt: todayIso(),
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:max-w-lg sm:p-6">
        <DialogHeader>
          <DialogTitle>{isEditing ? t("dialog.editTitle") : t("dialog.addTitle")}</DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="memorial-entry-category" className="text-xs font-semibold">
                {t("dialog.category")}
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="memorial-entry-category" className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATASET_CATEGORIES.map((key) => (
                    <SelectItem key={key} value={key}>
                      {t(`categories.${key}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="memorial-entry-year" className="text-xs font-semibold">
                {t("dialog.year")}
              </Label>
              <Input
                id="memorial-entry-year"
                inputMode="numeric"
                value={year}
                onChange={(e) => setYear(e.target.value.replace(/[^\d-]/g, "").slice(0, 8))}
                placeholder="1998"
                className="rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="memorial-entry-title" className="text-xs font-semibold">
                {t("dialog.itemTitle")}
              </Label>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {title.length} / {MAX_TITLE_CHARS}
              </span>
            </div>
            <Input
              id="memorial-entry-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("dialog.titlePlaceholder")}
              required
              maxLength={MAX_TITLE_CHARS}
              className="rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="memorial-entry-summary" className="text-xs font-semibold">
                {t("dialog.story")}
              </Label>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {summary.length} / {MAX_SUMMARY_CHARS}
              </span>
            </div>
            <Textarea
              id="memorial-entry-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t("dialog.storyPlaceholder")}
              required
              maxLength={MAX_SUMMARY_CHARS}
              className="rounded-xl leading-relaxed"
            />
          </div>

          {/* M8: Styled Custom Upload Controls (up to 3 images OR 1 video, <= 8 MB each) */}
          <div className="space-y-2.5 rounded-xl border border-border bg-secondary-surface/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">{t("dialog.attachment")}</p>
              <span className="text-[11px] text-muted-foreground">{t("dialog.mediaRulesHint")}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition-colors ${
                  hasVideo || imageCount >= MAX_IMAGES_PER_ENTRY || readingFiles
                    ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-60"
                    : "border-primary/40 bg-surface text-foreground hover:bg-primary-soft/40"
                }`}
              >
                <ImagePlus aria-hidden="true" className="size-3.5 text-primary" />
                {readingFiles ? t("dialog.readingFile") : t("dialog.uploadImagesBtn", { count: imageCount, max: MAX_IMAGES_PER_ENTRY })}
                <input
                  type="file"
                  multiple
                  accept={ALLOWED_IMAGE_ACCEPT}
                  disabled={hasVideo || imageCount >= MAX_IMAGES_PER_ENTRY || readingFiles}
                  className="sr-only"
                  onChange={handleImageUpload}
                />
              </label>

              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition-colors ${
                  imageCount > 0 || hasVideo || readingFiles
                    ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-60"
                    : "border-primary/40 bg-surface text-foreground hover:bg-primary-soft/40"
                }`}
              >
                <FileVideo aria-hidden="true" className="size-3.5 text-primary" />
                {t("dialog.uploadVideoBtn")}
                <input
                  type="file"
                  accept={ALLOWED_VIDEO_ACCEPT}
                  disabled={imageCount > 0 || hasVideo || readingFiles}
                  className="sr-only"
                  onChange={handleVideoUpload}
                />
              </label>
            </div>

            {mediaError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
                {mediaError}
              </p>
            )}

            {media.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-3">
                {media.map((entry) => (
                  <div
                    key={entry.id}
                    className={`relative overflow-hidden rounded-xl border border-border bg-surface ${
                      entry.kind === "video" ? "sm:col-span-3" : ""
                    }`}
                  >
                    {entry.kind === "image" && entry.url ? (
                      <div className="relative h-24 w-full">
                        <Image
                          src={entry.url}
                          alt={entry.name}
                          fill
                          sizes="160px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 p-2.5 text-xs">
                        {entry.kind === "video" ? (
                          <FileVideo aria-hidden="true" className="size-4 shrink-0 text-primary" />
                        ) : (
                          <ImagePlus aria-hidden="true" className="size-4 shrink-0 text-primary" />
                        )}
                        <div className="min-w-0 flex-1 pr-6">
                          <p className="truncate font-medium text-foreground">{entry.name}</p>
                          <p className="text-[10px] text-muted-foreground">{formatFileBytes(entry.size)}</p>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(entry.id)}
                      aria-label={t("dialog.removeMedia")}
                      className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* M2: Strict Opt-In Per-Item Consent */}
          <div className="space-y-2.5 rounded-xl border border-primary/20 bg-primary-soft/40 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
              {t("dialog.consentHeading")}
            </p>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="entry-include-memorial" className="cursor-pointer text-xs font-normal leading-snug text-foreground">
                {t("dialog.includeInMemorial")}
              </Label>
              <Switch
                id="entry-include-memorial"
                checked={visibility === "memorial"}
                onCheckedChange={(checked) => {
                  setVisibility(checked ? "memorial" : "private");
                  if (!checked) setAllowAi(false);
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="entry-allow-ai" className="flex cursor-pointer items-center gap-1.5 text-xs font-normal leading-snug text-foreground">
                <Sparkles aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                {t("dialog.allowAiItem")}
              </Label>
              <Switch
                id="entry-allow-ai"
                disabled={visibility !== "memorial"}
                checked={visibility === "memorial" && allowAi}
                onCheckedChange={setAllowAi}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" disabled={!title.trim() || !summary.trim() || readingFiles} className="rounded-xl">
              {t("actions.saveItem")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
