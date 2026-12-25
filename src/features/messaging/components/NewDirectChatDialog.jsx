"use client";

import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function NewDirectChatDialog({
  open,
  onOpenChange,
  allContacts,
  creating,
  onStartDirect,
}) {
  const t = useTranslations("Messaging");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("living.newDirectChat")}</DialogTitle>
          <DialogDescription>{t("newChatDescription")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-72 space-y-1.5 overflow-y-auto">
          {allContacts.length === 0 ? (
            <p className="py-4 text-center text-caption text-muted-foreground">
              {t("living.noContacts")}
            </p>
          ) : (
            allContacts.map((contact) => (
              <button
                key={`${contact.spaceId}-${contact.id}`}
                type="button"
                disabled={creating}
                onClick={() => onStartDirect(contact)}
                className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-surface px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
              >
                <MemberAvatar
                  person={{ name: contact.name }}
                  className="size-9"
                  sizes="36px"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-caption font-semibold text-foreground">
                    {contact.name}
                  </p>
                  <p className="truncate text-[0.7rem] text-muted-foreground">
                    {contact.spaceName}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
