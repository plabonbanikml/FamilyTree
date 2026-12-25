"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getPersonFromMembers, normalizeAttachments } from "@/features/death-vault/utils";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

function formatFileSize(bytes) {
  if (!bytes || typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VaultReaderDialog({
  item,
  members = [],
  open,
  onOpenChange,
  canModify = false,
  onEdit,
  onRequestDelete,
}) {
  const t = useTranslations("DeathVault");
  const [expandedImageId, setExpandedImageId] = useState(null);

  if (!item) return null;
  const meta = getCategoryMeta(item.category);
  const Icon = meta.icon;
  const attachments = normalizeAttachments(item);
  const beneficiaryList = Array.isArray(item.beneficiaries) ? item.beneficiaries : [];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setExpandedImageId(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl p-0">
        <div className="border-b border-border bg-primary-soft/50 px-6 pb-5 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
              <Icon aria-hidden="true" className="size-3.5" />
              {t(`categories.${item.category}`)}
            </span>
            <span className="rounded-full bg-surface/90 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border">
              {t(`priorities.${item.priority || "keepsake"}`)}
            </span>
          </div>
          <DialogHeader className="mt-3 text-left">
            <DialogTitle className="text-xl font-bold leading-snug text-foreground">{item.title}</DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CalendarClock aria-hidden="true" className="size-3.5" />
                {t(`rules.${item.rule}`)}
                {item.rule === "date" && item.releaseDate ? ` · ${item.releaseDate}` : ""}
              </span>
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-2xl border border-border bg-secondary-surface/45 p-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground">
              {item.note || t("emptyNoteFallback")}
            </p>
          </div>

          {attachments.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("attachmentsCount", { count: attachments.length })}
              </p>
              <div className="space-y-2.5">
                {attachments.map((file, idx) => {
                  const fileKey = file.id || `${file.name}-${idx}`;
                  const hasValidUrl = Boolean(file.url && (file.url.startsWith("data:") || file.url.startsWith("http") || file.url.startsWith("/")));
                  const isImage = Boolean(file.type?.startsWith("image/") && hasValidUrl);
                  const isExpanded = expandedImageId === fileKey;

                  return (
                    <div
                      key={fileKey}
                      className="overflow-hidden rounded-xl border border-border bg-secondary-surface/50"
                    >
                      {isImage && (
                        <div className={`relative w-full bg-background/80 transition-all ${isExpanded ? "h-[26rem]" : "h-52"}`}>
                          <Image
                            src={file.url}
                            alt={file.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 520px"
                            className={isExpanded ? "object-contain p-2" : "object-cover"}
                            unoptimized
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                            <FileText aria-hidden="true" className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">{file.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatFileSize(file.size) ? `${formatFileSize(file.size)} · ` : ""}
                              {hasValidUrl ? t("sealedAttachmentNote") : t("attachmentMetadataOnlyNote")}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {isImage && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setExpandedImageId(isExpanded ? null : fileKey)}
                              className="h-8 gap-1 rounded-lg px-2.5 text-[11px]"
                            >
                              {isExpanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                              {isExpanded ? t("collapsePreview") : t("expandPreview")}
                            </Button>
                          )}
                          {hasValidUrl && (
                            <Button asChild type="button" variant="outline" size="sm" className="h-8 gap-1 rounded-lg px-2.5 text-[11px]">
                              <a href={file.url} download={file.name} target="_blank" rel="noreferrer">
                                {isImage ? <Download className="size-3.5" /> : <ExternalLink className="size-3.5" />}
                                {t("openDownloadBtn")}
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("assignedTo")}
            </p>
            {beneficiaryList.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {beneficiaryList.map((id) => {
                  const person = getPersonFromMembers(members, id);
                  const displayName = person?.name || t("unknownMember");
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-xs font-medium text-foreground"
                    >
                      <VaultMemberAvatar person={person || { name: displayName }} sizeClass="size-6" sizes="24px" />
                      {displayName}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-secondary-surface px-3 py-1 text-xs font-medium text-muted-foreground">
                {item.rule === "never" ? t("ownerOnlyBadge") : t("unassignedBadge")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              {canModify ? (
                <>
                  <Lock aria-hidden="true" className="size-3.5 text-primary" />
                  {t("sealedInYourVault")}
                </>
              ) : (
                <>
                  <ShieldCheck aria-hidden="true" className="size-3.5 text-success" />
                  {t("verifiedReleaseLabel")}
                </>
              )}
            </p>

            {canModify && (
              <div className="flex items-center gap-2">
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
                  {t("editShort")}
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
                  {t("deleteShort")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
