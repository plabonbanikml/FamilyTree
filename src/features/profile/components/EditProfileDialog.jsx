"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function EditProfileDialog({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  saving,
  onSubmit,
}) {
  const t = useTranslations("Profile");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{t("editProfile")}</DialogTitle>
          <DialogDescription>{t("editDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block text-xs font-semibold">
            {t("displayName")}
            <Input
              className="mt-1 rounded-xl"
              value={draft.displayName}
              onChange={(e) =>
                onDraftChange({ ...draft, displayName: e.target.value })
              }
              required
            />
          </label>
          <label className="block text-xs font-semibold">
            {t("birthday")}
            <Input
              className="mt-1 rounded-xl"
              type="date"
              value={draft.dateOfBirth}
              onChange={(e) =>
                onDraftChange({ ...draft, dateOfBirth: e.target.value })
              }
              required
            />
          </label>
          <label className="block text-xs font-semibold">
            {t("bio")}
            <Textarea
              className="mt-1 rounded-xl"
              value={draft.bio}
              onChange={(e) => onDraftChange({ ...draft, bio: e.target.value })}
              maxLength={500}
            />
          </label>
          {["location", "occupation", "education", "phone"].map((key) => (
            <label key={key} className="block text-xs font-semibold">
              {t(key === "phone" ? "contact" : key)}
              <Input
                className="mt-1 rounded-xl"
                value={draft[key]}
                onChange={(e) =>
                  onDraftChange({ ...draft, [key]: e.target.value })
                }
              />
            </label>
          ))}
          <fieldset className="space-y-2 pt-1">
            <legend className="text-xs font-bold">{t("fieldVisibility")}</legend>
            {[
              { key: "visibleToFamily", label: t("visibleToFamily") },
              {
                key: "showBirthday",
                label: t("showField", { field: t("birthday") }),
              },
              {
                key: "showContact",
                label: t("showField", { field: t("contact") }),
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex min-h-9 items-center gap-2.5 text-xs"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={Boolean(draft[opt.key])}
                  onChange={(e) =>
                    onDraftChange({ ...draft, [opt.key]: e.target.checked })
                  }
                />
                {opt.label}
              </label>
            ))}
          </fieldset>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={saving} className="rounded-xl">
              {t("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
