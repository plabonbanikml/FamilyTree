"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Check,
  Copy,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  RefreshCw,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { QrCodeGraphic } from "@/features/emergency-bridge/components/QrCodeGraphic";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";

export function BridgeCardTab({
  card,
  publicPath,
  publicUrl,
  copied,
  saving,
  onCopyLink,
  onUpdateCard,
  onRotateToken,
  onReload,
}) {
  const t = useTranslations("EmergencyBridge");

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-card-heading font-semibold text-foreground">
              {t("card.title")}
            </h2>
            <p className="mt-0.5 text-caption text-muted-foreground">
              {card.active
                ? t("card.subtitle", { name: card.personName })
                : t("responder.pausedTitle")}
            </p>
          </div>
          <Badge variant={card.active ? "secondary" : "destructive"}>
            {card.active ? t("card.active") : t("card.paused")}
          </Badge>
        </div>

        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-primary/25 bg-gradient-to-b from-primary-soft/35 to-background p-6 text-center">
          <p className="text-timestamp font-bold uppercase tracking-widest text-primary">
            {t("card.printBadge")}
          </p>
          <h3 className="mt-1 text-section font-bold text-foreground">
            {card.personName}
          </h3>
          <p className="text-caption text-muted-foreground">
            {card.relationLabel} · {t("fields.bloodGroup")}:{" "}
            <strong className="text-destructive">
              {card.visibility?.showBloodGroup !== false && card.bloodGroup
                ? card.bloodGroup
                : "—"}
            </strong>
          </p>

          <div className="mt-5">
            <QrCodeGraphic
              value={publicUrl}
              label={t("card.qrAlt", { name: card.personName })}
              downloadLabel={t("card.downloadPng")}
              fileName={`emergency-qr-${card.id}`}
            />
          </div>

          <p className="mt-4 max-w-sm text-timestamp text-muted-foreground">
            {t("card.scanInstruction")}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary-surface/60 px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-timestamp text-foreground">
              {publicUrl}
            </code>
            <Button type="button" size="sm" variant="ghost" onClick={onCopyLink}>
              {copied ? (
                <Check aria-hidden="true" className="size-3.5 text-success" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
              {copied ? t("card.copied") : t("card.copyLink")}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" className="rounded-xl">
              <Link href={publicPath} target="_blank">
                <ExternalLink aria-hidden="true" className="size-3.5" />
                {t("card.openPublicPage")}
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              className="rounded-xl"
              onClick={() =>
                onUpdateCard(
                  { active: !card.active },
                  card.active ? "notices.cardPaused" : "notices.cardResumed"
                )
              }
            >
              {card.active ? (
                <>
                  <PauseCircle aria-hidden="true" className="size-3.5" />
                  {t("card.pauseCard")}
                </>
              ) : (
                <>
                  <PlayCircle aria-hidden="true" className="size-3.5" />
                  {t("card.resumeCard")}
                </>
              )}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  className="rounded-xl"
                >
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  {t("card.rotateToken")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("card.rotateConfirmTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("card.rotateConfirmDesc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={onRotateToken}
                  >
                    {t("card.rotateToken")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </section>

      <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("responder.previewHeading")}
          </h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            {t("responder.previewSubtitle")}
          </p>
        </div>

        <ResponderCardPreview
          key={card.id}
          card={card}
          onDispatched={() => {
            onReload();
            toast.success(t("notices.scanLogged"));
          }}
        />
      </section>
    </div>
  );
}
