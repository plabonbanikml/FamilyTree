"use client";

import Image from "next/image";
import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function EventPhotosTab({ photos, onAddPhotos, onSelectPhoto, canManage = false }) {
  const t = useTranslations("Events");
  const inputRef = useRef(null);

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("eventAlbum")}
        </h2>
        {canManage && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              className="rounded-xl text-xs"
            >
              {t("addPhotos")}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={onAddPhotos}
            />
          </>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo, i) => (
          <button
            type="button"
            key={`${photo.name}-${i}`}
            onClick={() => onSelectPhoto(photo)}
            className="relative aspect-square overflow-hidden rounded-xl border border-border"
          >
            <Image
              src={photo.src}
              alt={photo.name}
              fill
              sizes="25vw"
              className="object-cover"
              unoptimized
            />
          </button>
        ))}
      </div>
      {!photos.length && (
        <p className="py-12 text-center text-xs text-muted-foreground">
          {t("noPhotos")}
        </p>
      )}
    </section>
  );
}
