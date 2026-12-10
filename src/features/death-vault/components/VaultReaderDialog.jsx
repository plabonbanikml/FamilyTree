"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CalendarClock, FileText, Lock, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getPerson } from "@/features/death-vault/utils";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";

export function VaultReaderDialog({ item, open, onOpenChange, canModify = false, onEdit, onDelete }) {
  const t = useTranslations("DeathVault");
  if (!item) return null;
  const meta = getCategoryMeta(item.category);
  const Icon = meta.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl p-0">
        {/* Soft Heirloom Letterhead */}
        <div className="border-b border-border/70 bg-gradient-to-br from-primary-soft/55 via-[#FAF7F2] to-amber-50/50 px-6 pt-6 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
              <Icon aria-hidden="true" className="size-3.5" />
              {t(`categories.${item.category}`)}
            </span>
            <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border/70">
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
          {/* Letter / Document Body */}
          <div className="rounded-2xl border border-border/70 bg-[#FDFBF8] p-4">
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/95">
              {item.note || t("emptyNoteFallback")}
            </p>
          </div>

          {/* Attachment */}
          {item.file && (
            <div className="overflow-hidden rounded-xl border border-border/75 bg-secondary-surface/50">
              {item.file.type?.startsWith("image/") && item.file.url ? (
                <div className="relative h-52 w-full">
                  <Image
                    src={item.file.url}
                    alt={item.file.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 520px"
                    className="object-cover"
                    unoptimized={item.file.url.startsWith("blob:")}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3.5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <FileText aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{item.file.name}</p>
                    <p className="text-[11px] text-muted-foreground">{t("sealedAttachmentNote")}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Assigned Beneficiaries */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("assignedTo")}
            </p>
            <div className="flex flex-wrap gap-2">
              {item.beneficiaries.map((id) => {
                const person = getPerson(id);
                if (!person) return null;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface py-1 pl-1 pr-3 text-xs font-medium text-foreground"
                  >
                    <span className="relative size-6 overflow-hidden rounded-full bg-primary-soft">
                      {person.portrait && (
                        <Image src={person.portrait} alt={person.name} fill sizes="24px" className="object-cover" />
                      )}
                    </span>
                    {person.name}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              {canModify ? (
                <>
                  <Lock aria-hidden="true" className="size-3.5 text-primary" />
                  {t("sealedInYourVault")}
                </>
              ) : (
                <>
                  <ShieldCheck aria-hidden="true" className="size-3.5 text-emerald-600" />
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
                  <Pencil className="size-3.5" />
                  {t("editShort")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    onDelete?.(item.id);
                    onOpenChange(false);
                  }}
                >
                  <Trash2 className="size-3.5" />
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
