"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, FileText, Paperclip, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  ALLOWED_ATTACHMENT_ACCEPT,
  MAX_ATTACHMENTS_PER_ITEM,
} from "@/features/death-vault/utils";
import { formatFileBytes } from "@/lib/browserFiles";

export function VaultItemAttachments({
  attachments,
  readingFiles,
  fileError,
  onFilesSelected,
  onRemoveAttachment,
}) {
  const t = useTranslations("DeathVault");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-semibold text-foreground">
          {t("attachment")}
        </Label>
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
          {attachments.length} / {MAX_ATTACHMENTS_PER_ITEM}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition-colors ${
            attachments.length >= MAX_ATTACHMENTS_PER_ITEM || readingFiles
              ? "cursor-not-allowed border-border bg-secondary-surface/40 text-muted-foreground opacity-60"
              : "border-border bg-secondary-surface/50 text-foreground hover:border-primary/50 hover:bg-primary-soft/30"
          }`}
        >
          <Paperclip aria-hidden="true" className="size-3.5 text-primary" />
          {readingFiles ? t("readingAttachment") : t("chooseFile")}
          <input
            type="file"
            multiple
            disabled={attachments.length >= MAX_ATTACHMENTS_PER_ITEM || readingFiles}
            accept={ALLOWED_ATTACHMENT_ACCEPT}
            className="sr-only"
            onChange={onFilesSelected}
          />
        </label>
        <span className="text-[11px] text-muted-foreground">
          {t("attachmentRulesHint")}
        </span>
      </div>

      {fileError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
          {fileError}
        </p>
      )}

      {attachments.length > 0 && (
        <ul className="space-y-1.5">
          {attachments.map((file, idx) => (
            <li
              key={file.id || `${file.name}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary-surface/60 px-3 py-2 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <FileText aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                <span className="truncate font-medium text-foreground">
                  {file.name}
                </span>
                {formatFileBytes(file.size) && (
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    ({formatFileBytes(file.size)})
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => onRemoveAttachment(file.id)}
                aria-label={t("removeAttachment")}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
