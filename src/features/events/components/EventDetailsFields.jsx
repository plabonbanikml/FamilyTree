"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ImagePlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALLOWED_IMAGE_ACCEPT,
  EVENT_CATEGORIES,
  EVENT_COVER_PRESETS,
  formatLocalizedNumber,
} from "@/features/events/utils/events";

const MAX_NAME_CHARS = 100;
const MAX_DESC_CHARS = 1000;

export function EventDetailsFields({ form, onFieldChange, onCustomCover }) {
  const t = useTranslations("Events");
  const locale = useLocale();

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="event-name" className="text-xs font-semibold">
            {t("eventName")}
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatLocalizedNumber((form.name || "").length, locale)} /{" "}
            {formatLocalizedNumber(MAX_NAME_CHARS, locale)}
          </span>
        </div>
        <Input
          id="event-name"
          value={form.name}
          onChange={(event) => onFieldChange("name", event.target.value)}
          placeholder={t("eventNamePlaceholder")}
          required
          maxLength={MAX_NAME_CHARS}
          className="rounded-xl"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="event-category" className="text-xs font-semibold">
            {t("category")}
          </Label>
          <Select
            value={form.category}
            onValueChange={(value) => onFieldChange("category", value)}
          >
            <SelectTrigger id="event-category" className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EVENT_CATEGORIES.map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`categories.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-mode" className="text-xs font-semibold">
            {t("eventMode")}
          </Label>
          <Select
            value={form.mode}
            onValueChange={(value) => onFieldChange("mode", value)}
          >
            <SelectTrigger id="event-mode" className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="simple">{t("simpleEvent")}</SelectItem>
              <SelectItem value="planned">{t("plannedEvent")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="event-description" className="text-xs font-semibold">
            {t("descriptionLabel")}
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatLocalizedNumber((form.description || "").length, locale)} /{" "}
            {formatLocalizedNumber(MAX_DESC_CHARS, locale)}
          </span>
        </div>
        <Textarea
          id="event-description"
          rows={3}
          value={form.description}
          onChange={(event) =>
            onFieldChange("description", event.target.value)
          }
          placeholder={t("descriptionPlaceholder")}
          maxLength={MAX_DESC_CHARS}
          className="rounded-xl"
        />
      </div>

      <div className="space-y-2.5 rounded-xl border border-border bg-secondary-surface/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-foreground">
            {t("chooseCover")}
          </p>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-primary/40 bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-primary-soft/40">
            <ImagePlus aria-hidden="true" className="size-3.5 text-primary" />
            {t("uploadCustomCover")}
            <input
              type="file"
              accept={ALLOWED_IMAGE_ACCEPT}
              className="sr-only"
              onChange={onCustomCover}
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {EVENT_COVER_PRESETS.map((preset) => {
            const selected = form.cover === preset.src;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onFieldChange("cover", preset.src)}
                className={`relative h-14 overflow-hidden rounded-lg border-2 transition ${
                  selected
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-border hover:border-primary/40"
                }`}
                title={t(preset.labelKey)}
              >
                <Image
                  src={preset.src}
                  alt={t(preset.labelKey)}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
