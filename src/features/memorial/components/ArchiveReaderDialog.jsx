"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Eye,
  FileVideo,
  Lock,
  Maximize2,
  Minimize2,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatYear, normalizeEntryMedia } from "@/features/memorial/utils";

export function ArchiveReaderDialog({
  item,
  open,
  onOpenChange,
  canModify = true,
  onEdit,
  onRequestDelete,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const [expandedId, setExpandedId] = useState(null);

  if (!item) return null;
  const media = normalizeEntryMedia(item);
  const inMemorial = item.visibility === "memorial";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setExpandedId(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[88dvh] max-w-xl overflow-y-auto rounded-2xl p-0">
        <div className="border-b border-border bg-primary-soft/50 px-6 pb-5 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-border">
              {t(`categories.${item.category}`)}
              {item.year ? ` · ${formatYear(item.year, locale)}` : ""}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                inMemorial ? "bg-success-soft text-success" : "bg-secondary-surface text-muted-foreground"
              }`}
            >
              {inMemorial ? <Eye className="size-3" /> : <Lock className="size-3" />}
              {inMemorial ? t("archive.includedInMemorial") : t("archive.privateDraft")}
            </span>
            {inMemorial && item.allowAi && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Sparkles className="size-3" />
                {t("archive.aiEnabled")}
              </span>
            )}
          </div>
          <DialogHeader className="mt-3 text-left">
            <DialogTitle className="text-xl font-bold leading-snug text-foreground">
              {item.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("reader.subtitle")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-2xl border border-border bg-secondary-surface/45 p-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground">{item.summary}</p>
          </div>

          {media.length > 0 && (
            <div className="space-y-2.5">
              {media.map((entry) => {
                const isExpanded = expandedId === entry.id;
                const isImage = entry.kind === "image" && Boolean(entry.url);
                return (
                  <div
                    key={entry.id}
                    className="overflow-hidden rounded-xl border border-border bg-secondary-surface/50"
                  >
                    {isImage && (
                      <div className={`relative w-full bg-background/80 ${isExpanded ? "h-[24rem]" : "h-52"}`}>
                        <Image
                          src={entry.url}
                          alt={entry.name}
                          fill
                          sizes="(max-width: 640px) 100vw, 520px"
                          unoptimized
                          className={isExpanded ? "object-contain p-2" : "object-cover"}
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                        {entry.kind === "video" && <FileVideo className="size-4 shrink-0 text-primary" />}
                        <span className="truncate">{entry.name}</span>
                      </span>
                      {isImage ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                        >
                          {isExpanded ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
                          {isExpanded ? t("reader.collapse") : t("reader.zoom")}
                        </Button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          {t("reader.metadataOnly")}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {canModify && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-xl"
                onClick={() => {
                  onOpenChange(false);
                  onEdit?.(item);
                }}
              >
                <Pencil aria-hidden="true" className="size-3.5" />
                {t("reader.editBtn")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                  onOpenChange(false);
                  onRequestDelete?.(item);
                }}
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                {t("reader.deleteBtn")}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
