"use client";

import { useTranslations } from "next-intl";
import { Eye, Paperclip, Pencil, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getPersonFromMembers,
  getShortName,
  normalizeAttachments,
} from "@/features/death-vault/utils";
import { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

export function VaultItemCard({
  item,
  members,
  stage,
  lockedByReport,
  onReadItem,
  onEditItem,
  onRequestDeleteItem,
  onManualOwnerRelease,
}) {
  const t = useTranslations("DeathVault");
  const meta = getCategoryMeta(item.category);
  const Icon = meta.icon;
  const attachments = normalizeAttachments(item);
  const assignedIds = Array.isArray(item.beneficiaries)
    ? item.beneficiaries
    : [];
  const isUnassigned = item.rule !== "never" && assignedIds.length === 0;

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
            >
              <Icon aria-hidden="true" className="size-3" />
              {t(`categories.${item.category}`)}
            </span>
            {item.priority === "immediate" && (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
                {t("priorities.immediateShort")}
              </span>
            )}
            {isUnassigned && (
              <span className="rounded-full bg-brand-accent-soft px-2 py-0.5 text-[10px] font-semibold text-brand-accent-foreground">
                {t("unassignedBadge")}
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("readItem", { title: item.title })}
              onClick={() => onReadItem(item)}
              className="text-muted-foreground hover:text-primary"
            >
              <Eye className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={lockedByReport}
              aria-label={t("editItem", { title: item.title })}
              onClick={() => onEditItem(item)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={lockedByReport}
              aria-label={t("deleteItem", { title: item.title })}
              onClick={() => onRequestDeleteItem(item)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onReadItem(item)}
          className="mt-2.5 block w-full text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <h3 className="text-sm font-bold leading-snug text-foreground group-hover:text-primary">
            {item.title}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {item.note || t("emptyNoteFallback")}
          </p>
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {attachments.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1 text-[11px] font-medium text-foreground">
              <Paperclip aria-hidden="true" className="size-3 shrink-0 text-primary" />
              {t("attachmentsCount", { count: attachments.length })}
            </span>
          )}
          {item.rule === "manual" &&
            !item.manualReleasedAt &&
            stage === "active" &&
            assignedIds.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onManualOwnerRelease(item.id)}
                className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
              >
                <Send aria-hidden="true" className="size-3" />
                {t("releaseManualNowBtn")}
              </Button>
            )}
          {item.manualReleasedAt && (
            <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success">
              {t("simTab.ownerReleasedBadge")}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex min-w-0 items-center">
          {assignedIds.length > 0 ? (
            <>
              <div className="flex items-center -space-x-1.5">
                {assignedIds.slice(0, 3).map((id) => {
                  const person = getPersonFromMembers(members, id);
                  return (
                    <VaultMemberAvatar
                      key={id}
                      person={person || { name: "?" }}
                      sizeClass="size-6"
                      sizes="24px"
                      className="ring-2 ring-surface"
                    />
                  );
                })}
              </div>
              <span className="truncate pl-2 text-[11px] font-medium text-muted-foreground">
                {assignedIds
                  .map((id) =>
                    getShortName(getPersonFromMembers(members, id)?.name || "")
                  )
                  .filter(Boolean)
                  .join(", ") ||
                  t("assignedCountShort", {
                    count: assignedIds.length,
                  })}
              </span>
            </>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground">
              {item.rule === "never"
                ? t("ownerOnlyBadge")
                : t("unassignedBadge")}
            </span>
          )}
        </div>

        <span className="shrink-0 rounded-md bg-secondary-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          {t(`ruleShort.${item.rule}`)}
        </span>
      </div>
    </article>
  );
}
