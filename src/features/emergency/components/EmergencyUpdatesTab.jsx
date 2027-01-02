"use client";

import { useTranslations } from "next-intl";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function EmergencyUpdatesTab({
  emergency,
  manage,
  busy,
  updateText,
  onUpdateTextChange,
  onPatchAlert,
  fmt,
}) {
  const t = useTranslations("EmergencyFeed");

  return (
    <div className="space-y-4">
      {manage && emergency.lifecycle === "active" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!updateText.trim()) return;
            const ok = await onPatchAlert({
              action: "addUpdate",
              text: updateText.trim(),
            });
            if (ok) onUpdateTextChange("");
          }}
          className="flex gap-2 rounded-2xl border border-border bg-card p-3 shadow-xs"
        >
          <Textarea
            value={updateText}
            onChange={(e) => onUpdateTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (!busy && updateText.trim()) e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={t("updatePlaceholder")}
            aria-label={t("updatePlaceholder")}
            className="min-h-12 flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={busy || !updateText.trim()}
            aria-label={t("postUpdate")}
            title={t("postUpdate")}
          >
            <Send aria-hidden="true" className="size-4" />
            <span className="sr-only">{t("postUpdate")}</span>
          </Button>
        </form>
      )}
      {emergency.updates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-caption text-muted-foreground">
          {t("noUpdates")}
        </div>
      ) : (
        emergency.updates.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <p className="text-body text-foreground">{item.text}</p>
            <p className="mt-2 text-timestamp text-muted-foreground">
              {item.authorName} · {fmt(item.time)}
            </p>
          </article>
        ))
      )}
    </div>
  );
}
