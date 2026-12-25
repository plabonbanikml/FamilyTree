"use client";

import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function PostPhotoGrid({ images, prefix, onOpenImage }) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();

  if (!images.length) return null;
  const columns =
    images.length === 1
      ? "grid-cols-1"
      : images.length === 2 || images.length === 4
        ? "grid-cols-2"
        : "grid-cols-3";

  return (
    <div
      className={`grid ${columns} gap-1.5 overflow-hidden rounded-xl bg-secondary-surface ${
        images.length > 1 ? "grid-rows-2" : ""
      }`}
    >
      {images.slice(0, 5).map((image, index) => (
        <button
          key={`${prefix}-${index}`}
          type="button"
          onClick={() => onOpenImage(index)}
          aria-label={t("openImage", { index: format.number(index + 1) })}
          className={`group relative overflow-hidden focus-visible:outline-2 focus-visible:outline-ring ${
            images.length === 1 ? "aspect-[16/10] w-full" : "min-h-40"
          } ${images.length === 3 && index === 0 ? "row-span-2" : ""}`}
        >
          <Image
            src={image.src}
            alt={image.name || t("postImage")}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 680px"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
          {index === 4 && images.length > 5 && (
            <span className="absolute inset-0 flex items-center justify-center bg-foreground/60 text-section font-semibold text-background">
              +{format.number(images.length - 5)}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function PostImageLightbox({ images, viewerIndex, onViewerIndexChange }) {
  const t = useTranslations("SocialFeed");

  return (
    <Dialog
      open={viewerIndex !== null}
      onOpenChange={(open) => {
        if (!open) onViewerIndexChange(null);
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
                    onViewerIndexChange(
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
                    onViewerIndexChange((viewerIndex + 1) % images.length)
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
  );
}
