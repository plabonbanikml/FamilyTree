"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { FileVideo, ImagePlus, Sparkles, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { DATASET_CATEGORIES } from "@/features/memorial/data/memorialSeed";

const EMPTY_FORM = {
  id: null,
  category: "notes",
  title: "",
  year: String(new Date().getFullYear()),
  summary: "",
  visibility: "memorial",
  allowAi: true,
  mediaType: "none",
  mediaUrl: null,
  mediaName: "",
};

export function ArchiveItemDialog({ open, onOpenChange, initialItem, onSave }) {
  const t = useTranslations("Memorial");
  const [form, setForm] = useState(() =>
    initialItem ? { ...EMPTY_FORM, ...initialItem } : EMPTY_FORM
  );
  const createdBlobUrlsRef = useRef([]);

  useEffect(() => {
    const urls = createdBlobUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    createdBlobUrlsRef.current.push(objectUrl);
    const mediaType = file.type.startsWith("video/")
      ? "video"
      : file.type.startsWith("image/")
        ? "image"
        : "file";
    setForm((current) => ({
      ...current,
      mediaType,
      mediaUrl: objectUrl,
      mediaName: file.name,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) return;
    onSave({
      ...form,
      title: form.title.trim(),
      summary: form.summary.trim(),
      year: form.year.trim(),
      allowAi: form.visibility === "memorial" ? form.allowAi : false,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {form.id ? t("dialog.editTitle") : t("dialog.addTitle")}
          </DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-caption font-medium">
              {t("dialog.category")}
              <Select
                value={form.category}
                onValueChange={(category) => setForm((c) => ({ ...c, category }))}
              >
                <SelectTrigger className="mt-1.5 w-full">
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
            </label>

            <label className="block text-caption font-medium">
              {t("dialog.year")}
              <Input
                className="mt-1.5"
                value={form.year}
                onChange={(e) => setForm((c) => ({ ...c, year: e.target.value }))}
                placeholder="2025"
                maxLength={12}
              />
            </label>
          </div>

          <label className="block text-caption font-medium">
            {t("dialog.itemTitle")}
            <Input
              className="mt-1.5"
              value={form.title}
              onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))}
              placeholder={t("dialog.titlePlaceholder")}
              required
              maxLength={120}
            />
          </label>

          <label className="block text-caption font-medium">
            {t("dialog.story")}
            <Textarea
              className="mt-1.5 min-h-28"
              value={form.summary}
              onChange={(e) => setForm((c) => ({ ...c, summary: e.target.value }))}
              placeholder={t("dialog.storyPlaceholder")}
              required
              maxLength={1200}
            />
          </label>

          <div className="rounded-lg border bg-muted/40 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-caption font-medium">
              {form.category === "videos" ? (
                <FileVideo aria-hidden="true" className="size-4 text-primary" />
              ) : (
                <ImagePlus aria-hidden="true" className="size-4 text-primary" />
              )}
              <span>{t("dialog.attachment")}</span>
            </label>
            <Input
              className="mt-2"
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
            />
            {form.mediaName && (
              <p className="mt-1.5 text-timestamp text-muted-foreground">
                {form.mediaName}
              </p>
            )}
            {form.mediaUrl && form.mediaType === "image" && (
              <div className="relative mt-2 h-36 w-full overflow-hidden rounded-md border">
                <Image
                  src={form.mediaUrl}
                  alt={form.title || form.mediaName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            )}
            {form.mediaUrl && form.mediaType === "video" && (
              <video
                src={form.mediaUrl}
                controls
                className="mt-2 max-h-40 w-full rounded-md border"
              />
            )}
          </div>

          <div className="space-y-2.5 rounded-lg border border-primary/20 bg-primary-soft/50 p-3.5">
            <p className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
              <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
              {t("dialog.consentHeading")}
            </p>

            <label className="flex items-start gap-2.5 text-caption">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-primary"
                checked={form.visibility === "memorial"}
                onChange={(e) =>
                  setForm((c) => ({
                    ...c,
                    visibility: e.target.checked ? "memorial" : "private",
                    allowAi: e.target.checked ? c.allowAi : false,
                  }))
                }
              />
              <span>{t("dialog.includeInMemorial")}</span>
            </label>

            <label className="flex items-start gap-2.5 text-caption">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-primary"
                disabled={form.visibility !== "memorial"}
                checked={form.visibility === "memorial" && form.allowAi}
                onChange={(e) =>
                  setForm((c) => ({ ...c, allowAi: e.target.checked }))
                }
              />
              <span className="flex items-center gap-1.5">
                <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
                {t("dialog.allowAiItem")}
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("actions.cancel")}
            </Button>
            <Button type="submit">{t("actions.saveItem")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
