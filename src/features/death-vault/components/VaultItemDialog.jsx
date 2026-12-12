"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, Paperclip, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VAULT_CATEGORIES, VAULT_TEMPLATES, getPerson } from "@/features/death-vault/utils";

const makeId = () => globalThis.crypto?.randomUUID?.() || `vault-${Date.now()}-${Math.random()}`;

export function VaultItemDialog({ open, onOpenChange, editingItem, beneficiaryIds, onSave }) {
  const t = useTranslations("DeathVault");
  const [title, setTitle] = useState(editingItem?.title || "");
  const [category, setCategory] = useState(editingItem?.category || "letters");
  const [priority, setPriority] = useState(editingItem?.priority || "keepsake");
  const [note, setNote] = useState(editingItem?.note || "");
  const [beneficiaries, setBeneficiaries] = useState(
    editingItem?.beneficiaries?.length ? editingItem.beneficiaries : beneficiaryIds.slice(0, 1),
  );
  const [rule, setRule] = useState(editingItem?.rule || "verified");
  const [releaseDate, setReleaseDate] = useState(editingItem?.releaseDate || "2026-12-15");
  const [file, setFile] = useState(editingItem?.file || null);

  function applyTemplate(tpl) {
    setCategory(tpl.category);
    setPriority(tpl.priority);
    setRule(tpl.rule);
    setTitle(t(tpl.titleKey));
    setNote(t(tpl.noteKey));
  }

  function toggleBeneficiary(id) {
    setBeneficiaries((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || beneficiaries.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    onSave({
      id: editingItem?.id || makeId(),
      title: title.trim(),
      category,
      priority,
      note: note.trim(),
      beneficiaries,
      rule,
      releaseDate: rule === "date" ? releaseDate : null,
      file,
      updatedAt: today,
    });
    onOpenChange(false);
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

        {/* Guided Starter Templates (only when creating a new item) */}
        {!editingItem && (
          <div className="space-y-2 rounded-xl border border-border/70 bg-secondary-surface/55 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles aria-hidden="true" className="size-3.5 text-amber-600" />
              {t("guidedTemplates")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {VAULT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="rounded-full border border-border/80 bg-white px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft/50 hover:text-primary"
                >
                  {t(`categories.${tpl.category}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="vault-item-title" className="text-xs font-semibold text-foreground">
              {t("itemTitle")}
            </label>
            <Input
              id="vault-item-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("itemTitlePlaceholder")}
              required
              maxLength={120}
              className="rounded-xl"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{t("category")}</label>
              <Select value={category} onValueChange={setCategory}>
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
              <label className="text-xs font-semibold text-foreground">{t("priorityLabel")}</label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">{t("priorities.immediate")}</SelectItem>
                  <SelectItem value="estate">{t("priorities.estate")}</SelectItem>
                  <SelectItem value="keepsake">{t("priorities.keepsake")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vault-item-note" className="text-xs font-semibold text-foreground">
              {t("note")}
            </label>
            <Textarea
              id="vault-item-note"
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("notePlaceholder")}
              maxLength={2000}
              className="rounded-xl leading-relaxed"
            />
          </div>

          {/* Local Attachment */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">{t("attachment")}</label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-border bg-secondary-surface/50 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary-soft/30">
                <Paperclip aria-hidden="true" className="size-3.5 text-primary" />
                {t("chooseFile")}
                <input
                  type="file"
                  accept="image/*,audio/*,video/*,.pdf,.txt"
                  className="sr-only"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) {
                      setFile({
                        name: selected.name,
                        type: selected.type,
                        url: URL.createObjectURL(selected),
                      });
                    }
                  }}
                />
              </label>
              {file && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1.5 text-xs text-foreground">
                  <FileText aria-hidden="true" className="size-3.5 text-primary" />
                  <span className="max-w-[14rem] truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label={t("removeAttachment")}
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              )}
            </div>
          </div>

          {/* Beneficiary Picker */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-foreground">{t("beneficiaries")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {beneficiaryIds.map((id) => {
                const person = getPerson(id);
                if (!person) return null;
                const checked = beneficiaries.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleBeneficiary(id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all ${
                      checked
                        ? "border-primary bg-primary-soft/60 text-foreground shadow-2xs"
                        : "border-border/80 bg-white text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-primary-soft">
                      {person.portrait && (
                        <Image src={person.portrait} alt={person.name} fill sizes="32px" className="object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-foreground">{person.name}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {t(`relations.${person.relationKey}`)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {beneficiaries.length === 0 && (
              <p className="text-xs text-destructive">{t("selectBeneficiaryHint")}</p>
            )}
          </fieldset>

          {/* Release Rule */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-foreground">{t("releaseRule")}</label>
              <Select value={rule} onValueChange={setRule}>
                <SelectTrigger className="w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["verified", "date", "manual", "never"].map((key) => (
                    <SelectItem key={key} value={key}>
                      {t(`rules.${key}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {rule === "date" && (
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="vault-release-date" className="text-xs font-semibold text-foreground">
                  {t("releaseDate")}
                </label>
                <Input
                  id="vault-release-date"
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!title.trim() || beneficiaries.length === 0} className="rounded-xl">
              {t("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
