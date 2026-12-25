"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { todayIso } from "@/features/memorial/utils";

export function MemorialTributeWall({
  tributes = [],
  sessionUserId,
  sessionUserName,
  canModerate = false,
  onAddTribute,
  onDeleteTribute,
}) {
  const t = useTranslations("Memorial");
  const [tributeAuthor, setTributeAuthor] = useState(sessionUserName || "");
  const [tributeRelation, setTributeRelation] = useState("");
  const [tributeMessage, setTributeMessage] = useState("");
  const [pendingDeleteTribute, setPendingDeleteTribute] = useState(null);

  function handleTributeSubmit(event) {
    event.preventDefault();
    if (!tributeMessage.trim()) return;
    onAddTribute({
      id: globalThis.crypto?.randomUUID?.() || `trib-${Date.now()}`,
      authorId: sessionUserId || "guest",
      author: tributeAuthor.trim() || sessionUserName || t("family.defaultAuthor"),
      relation: tributeRelation.trim() || t("family.defaultRelation"),
      date: todayIso(),
      message: tributeMessage.trim(),
    });
    setTributeRelation("");
    setTributeMessage("");
  }

  return (
    <>
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <div>
          <h3 className="text-card-heading font-semibold text-foreground">
            {t("family.tributeWallTitle")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("family.tributeWallSubtitle")}</p>
        </div>

        <form onSubmit={handleTributeSubmit} className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="tribute-author" className="text-[11px] font-semibold text-foreground">
                {t("family.yourName")}
              </Label>
              <Input
                id="tribute-author"
                value={tributeAuthor}
                onChange={(e) => setTributeAuthor(e.target.value)}
                placeholder={t("family.yourName")}
                className="rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tribute-relation" className="text-[11px] font-semibold text-foreground">
                {t("family.yourRelation")}
              </Label>
              <Input
                id="tribute-relation"
                value={tributeRelation}
                onChange={(e) => setTributeRelation(e.target.value)}
                placeholder={t("family.yourRelation")}
                className="rounded-xl text-xs"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="tribute-message" className="text-[11px] font-semibold text-foreground">
              {t("family.tributeLabel")}
            </Label>
            <Textarea
              id="tribute-message"
              value={tributeMessage}
              onChange={(e) => setTributeMessage(e.target.value)}
              placeholder={t("family.tributePlaceholder")}
              className="min-h-20 rounded-xl text-xs"
              required
            />
          </div>
          <Button type="submit" size="sm" className="w-full rounded-xl">
            {t("family.postTribute")}
          </Button>
        </form>

        {!tributes.length ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {t("family.noTributesYet")}
          </p>
        ) : (
          <div className="space-y-3 pt-1">
            {tributes.map((tribute) => {
              const canDelete = canModerate || (sessionUserId && tribute.authorId === sessionUserId);
              return (
                <article key={tribute.id} className="rounded-xl border border-border bg-secondary-surface/50 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground">
                        {tribute.author}
                        <span className="font-normal text-muted-foreground"> · {tribute.relation}</span>
                      </p>
                      <time className="text-[11px] text-muted-foreground">{tribute.date}</time>
                    </div>
                    {canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("family.deleteTribute")}
                        onClick={() => setPendingDeleteTribute(tribute)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-foreground/90">{tribute.message}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <AlertDialog
        open={Boolean(pendingDeleteTribute)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteTribute(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("family.deleteTributeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("family.deleteTributeDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingDeleteTribute) onDeleteTribute(pendingDeleteTribute.id);
                setPendingDeleteTribute(null);
              }}
            >
              {t("reader.deleteBtn")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
