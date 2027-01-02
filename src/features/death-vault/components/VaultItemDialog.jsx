"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { todayIso } from "@/lib/dateUtils";
import {
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_ITEM,
  normalizeAttachments,
} from "@/features/death-vault/utils";
import { VaultItemContentFields } from "@/features/death-vault/components/VaultItemContentFields";
import { VaultItemReleaseFields } from "@/features/death-vault/components/VaultItemReleaseFields";
import { readFileAsDataUrl } from "@/lib/browserFiles";

const MAX_INLINE_PREVIEW_BYTES = 512 * 1024;

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `vault-${Date.now()}-${Math.random()}`;

export function VaultItemDialog({
  open,
  onOpenChange,
  editingItem,
  initialTemplate = null,
  members = [],
  beneficiaryIds = [],
  onSave,
}) {
  const t = useTranslations("DeathVault");
  const [step, setStep] = useState("content");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(
    editingItem?.title || (initialTemplate ? t(initialTemplate.titleKey) : "")
  );
  const [category, setCategory] = useState(
    editingItem?.category || initialTemplate?.category || "letters"
  );
  const [priority, setPriority] = useState(
    editingItem?.priority || initialTemplate?.priority || "keepsake"
  );
  const [note, setNote] = useState(
    editingItem?.note || (initialTemplate ? t(initialTemplate.noteKey) : "")
  );
  const [beneficiaries, setBeneficiaries] = useState(
    Array.isArray(editingItem?.beneficiaries) ? editingItem.beneficiaries : []
  );
  const [rule, setRule] = useState(
    editingItem?.rule || initialTemplate?.rule || "verified"
  );
  const [releaseDate, setReleaseDate] = useState(
    editingItem?.releaseDate || todayIso()
  );
  const [attachments, setAttachments] = useState(() =>
    normalizeAttachments(editingItem)
  );
  const [fileError, setFileError] = useState("");
  const [readingFiles, setReadingFiles] = useState(false);

  function applyTemplate(tpl) {
    setCategory(tpl.category);
    setPriority(tpl.priority);
    setRule(tpl.rule);
    setTitle(t(tpl.titleKey));
    setNote(t(tpl.noteKey));
    if (tpl.rule === "never") setBeneficiaries([]);
  }

  function handleRuleChange(nextRule) {
    setRule(nextRule);
    if (nextRule === "never") {
      setBeneficiaries([]);
    }
  }

  function toggleBeneficiary(id) {
    setBeneficiaries((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleFilesSelected(event) {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selectedFiles.length) return;

    const remainingSlots = MAX_ATTACHMENTS_PER_ITEM - attachments.length;
    if (remainingSlots <= 0) {
      setFileError(t("attachmentMaxError", { max: MAX_ATTACHMENTS_PER_ITEM }));
      return;
    }

    setReadingFiles(true);
    const accepted = [];
    let rejectedMessage = "";
    for (const file of selectedFiles) {
      if (accepted.length >= remainingSlots) {
        rejectedMessage = t("attachmentMaxError", {
          max: MAX_ATTACHMENTS_PER_ITEM,
        });
        break;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        rejectedMessage = t("attachmentSizeError", { name: file.name });
        continue;
      }
      const inlineUrl =
        file.type?.startsWith("image/") && file.size <= MAX_INLINE_PREVIEW_BYTES
          ? await readFileAsDataUrl(file)
          : null;
      accepted.push({
        id: makeId(),
        name: file.name,
        type: file.type,
        size: file.size,
        url: inlineUrl,
        rawFile: file,
      });
    }

    if (accepted.length) {
      setAttachments((prev) => [...prev, ...accepted]);
    }
    setFileError(rejectedMessage);
    setReadingFiles(false);
  }

  function removeAttachment(fileId) {
    setAttachments((prev) => prev.filter((entry) => entry.id !== fileId));
    setFileError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || readingFiles) return;
    if (!title.trim()) {
      setStep("content");
      return;
    }
    const today = todayIso();
    const nextBeneficiaries = rule === "never" ? [] : beneficiaries;

    setSaving(true);
    try {
      await onSave({
        id: editingItem?.id || makeId(),
        title: title.trim(),
        category,
        priority,
        note: note.trim(),
        beneficiaries: nextBeneficiaries,
        rule,
        releaseDate: rule === "date" ? releaseDate : null,
        manualReleasedAt: editingItem?.manualReleasedAt || null,
        attachments,
        updatedAt: today,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editingItem ? t("editItemTitle") : t("newItem")}
          </DialogTitle>
          <DialogDescription>{t("dialogSubtitle")}</DialogDescription>
        </DialogHeader>

        <div
          className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary-surface/80 p-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={step === "content"}
            onClick={() => setStep("content")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              step === "content"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText aria-hidden="true" className="size-3.5 text-primary" />
            {t("editorSteps.content")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === "release"}
            onClick={() => setStep("release")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              step === "release"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ShieldCheck aria-hidden="true" className="size-3.5 text-primary" />
            {t("editorSteps.release")}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === "content" ? (
            <VaultItemContentFields
              isEditing={Boolean(editingItem)}
              title={title}
              category={category}
              priority={priority}
              note={note}
              attachments={attachments}
              readingFiles={readingFiles}
              fileError={fileError}
              onApplyTemplate={applyTemplate}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onPriorityChange={setPriority}
              onNoteChange={setNote}
              onFilesSelected={handleFilesSelected}
              onRemoveAttachment={removeAttachment}
            />
          ) : (
            <VaultItemReleaseFields
              rule={rule}
              releaseDate={releaseDate}
              members={members}
              beneficiaryIds={beneficiaryIds}
              beneficiaries={beneficiaries}
              onRuleChange={handleRuleChange}
              onReleaseDateChange={setReleaseDate}
              onToggleBeneficiary={toggleBeneficiary}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <div>
              {step === "release" ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="gap-1.5 rounded-xl text-xs"
                  onClick={() => setStep("content")}
                >
                  <ArrowLeft aria-hidden="true" className="size-3.5" />
                  {t("editorSteps.back")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => onOpenChange(false)}
                >
                  {t("cancel")}
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step === "content" && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!title.trim()}
                  className="gap-1.5 rounded-xl"
                  onClick={() => setStep("release")}
                >
                  {t("editorSteps.next")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Button>
              )}
              <Button
                type="submit"
                disabled={!title.trim() || readingFiles || saving}
                className="rounded-xl"
              >
                {t("save")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
