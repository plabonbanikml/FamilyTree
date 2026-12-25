"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { QrCodeGraphic } from "@/features/emergency-bridge/components/QrCodeGraphic";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";

const BLOCK_TITLE_KEY = {
  localPhotoServiceOffline: "photoId.offlineTitle",
  photoReferenceNotEnrolled: "photoId.notEnrolledTitle",
  photoReferenceReenrollRequired: "photoId.reenrollTitle",
};

const BLOCK_DESC_KEY = {
  localPhotoServiceOffline: "photoId.offlineDesc",
  photoReferenceNotEnrolled: "photoId.notEnrolledDesc",
  photoReferenceReenrollRequired: "photoId.reenrollDesc",
  no_face_detected: "photoId.errors.noFaceDetected",
  multiple_faces_detected: "photoId.errors.multipleFacesDetected",
  image_too_blurry: "photoId.errors.imageTooBlurry",
  poor_lighting: "photoId.errors.poorLighting",
  face_too_small: "photoId.errors.faceTooSmall",
  image_too_small: "photoId.errors.imageTooSmall",
  low_detection_confidence: "photoId.errors.lowDetectionConfidence",
  photoIdNotConsented: "photoId.errors.photoIdNotConsented",
};

export function PhotoIdentifyResultPanel({
  phase,
  matchedCard,
  matchedUrl,
  matchMeta,
  blockReason,
  coords,
  autoDispatch,
}) {
  const t = useTranslations("EmergencyBridge");
  const format = useFormatter();

  return (
    <div className="space-y-4">
      {phase === "matched" && matchedCard ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/35 bg-success-soft px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
              <div>
                <p className="font-bold text-foreground">
                  {matchedCard.personName}
                </p>
                <p className="text-[0.72rem] text-muted-foreground">
                  {t("photoId.qrUnlockedDesc")}
                </p>
                {matchMeta && (
                  <p className="mt-1 text-[0.7rem] font-medium text-foreground/80">
                    {t("photoId.biometricScoreBadge", {
                      model: matchMeta.model || "buffalo_l",
                      score:
                        typeof matchMeta.similarity === "number"
                          ? matchMeta.similarity.toFixed(3)
                          : "—",
                      threshold:
                        typeof matchMeta.threshold === "number"
                          ? matchMeta.threshold.toFixed(2)
                          : "—",
                    })}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-bold text-primary">
                {t("photoId.qrUnlockedTitle")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("photoId.qrUnlockedDesc")}
              </p>
              <Link
                href={`/bridge/${matchedCard.token}`}
                className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-primary hover:underline"
              >
                {t("photoId.openDirectQrPage")}
                <ExternalLink aria-hidden="true" className="size-3" />
              </Link>
            </div>
            <div className="shrink-0">
              <QrCodeGraphic
                value={matchedUrl}
                label={t("card.qrAlt", { name: matchedCard.personName })}
                downloadLabel={t("card.downloadPng")}
                fileName={`emergency-qr-${matchedCard.id}`}
                size={112}
              />
            </div>
          </div>

          <ResponderCardPreview
            key={`${matchedCard.id}-${autoDispatch?.id || "match"}`}
            card={matchedCard}
            source="ai_photo_id"
            initialLocation={coords}
            initialDispatch={autoDispatch}
          />
        </>
      ) : phase === "blocked" ? (
        <Card className="rounded-2xl border border-warning/35 bg-warning-soft shadow-xs">
          <CardContent className="space-y-3 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-card text-warning">
              <ShieldOff aria-hidden="true" className="size-7" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              {t(BLOCK_TITLE_KEY[blockReason] || "photoId.blockedTitle")}
            </h2>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
              {t(BLOCK_DESC_KEY[blockReason] || "photoId.blockedDesc")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-2xl border border-dashed border-border bg-card shadow-xs">
          <CardContent className="space-y-4 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ShieldCheck aria-hidden="true" className="size-7" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {t("photoId.awaitingTitle")}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
                {t("photoId.awaitingDesc")}
              </p>
            </div>
            <ol className="mx-auto max-w-sm space-y-2 text-left text-xs text-muted-foreground">
              <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">
                {format.number(1)}. {t("photoId.guard1")}
              </li>
              <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">
                {format.number(2)}. {t("photoId.guard2")}
              </li>
              <li className="rounded-xl bg-secondary-surface/70 px-3 py-2">
                {format.number(3)}. {t("photoId.guard3")}
              </li>
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
