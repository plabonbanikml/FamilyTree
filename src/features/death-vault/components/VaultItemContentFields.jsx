"use client";

import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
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
import { VAULT_CATEGORIES, VAULT_TEMPLATES } from "@/features/death-vault/utils";
import { VaultItemAttachments } from "@/features/death-vault/components/VaultItemAttachments";

const MAX_TITLE_CHARS = 120;
const MAX_NOTE_CHARS = 2000;

export function VaultItemContentFields({
  isEditing,
  title,
  category,
  priority,
  note,
  attachments,
  readingFiles,
  fileError,
  onApplyTemplate,
  onTitleChange,
  onCategoryChange,
  onPriorityChange,
  onNoteChange,
  onFilesSelected,
  onRemoveAttachment,
}) {
  const t = useTranslations("DeathVault");

  return (
    <>
      {!isEditing && (
        <div className="space-y-2 rounded-xl border border-border bg-secondary-surface/55 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles
              aria-hidden="true"
              className="size-3.5 text-brand-accent-foreground"
            />
            {t("guidedTemplates")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {VAULT_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => onApplyTemplate(template)}
                className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft/50 hover:text-primary"
              >
                {t(`categories.${template.category}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="vault-item-title"
            className="text-xs font-semibold text-foreground"
          >
            {t("itemTitle")}
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {title.length} / {MAX_TITLE_CHARS}
          </span>
        </div>
        <Input
          id="vault-item-title"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder={t("itemTitlePlaceholder")}
          required
          maxLength={MAX_TITLE_CHARS}
          className="rounded-xl"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            {t("category")}
          </Label>
          <Select value={category} onValueChange={onCategoryChange}>
            <SelectTrigger className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VAULT_CATEGORIES.map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`categories.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            {t("priorityLabel")}
          </Label>
          <Select value={priority} onValueChange={onPriorityChange}>
            <SelectTrigger className="w-full rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="immediate">
                {t("priorities.immediate")}
              </SelectItem>
              <SelectItem value="estate">{t("priorities.estate")}</SelectItem>
              <SelectItem value="keepsake">
                {t("priorities.keepsake")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="vault-item-note"
            className="text-xs font-semibold text-foreground"
          >
            {t("note")}
          </Label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {note.length} / {MAX_NOTE_CHARS}
          </span>
        </div>
        <Textarea
          id="vault-item-note"
          rows={5}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder={t("notePlaceholder")}
          maxLength={MAX_NOTE_CHARS}
          className="rounded-xl leading-relaxed"
        />
      </div>

      <VaultItemAttachments
        attachments={attachments}
        readingFiles={readingFiles}
        fileError={fileError}
        onFilesSelected={onFilesSelected}
        onRemoveAttachment={onRemoveAttachment}
      />
    </>
  );
}
