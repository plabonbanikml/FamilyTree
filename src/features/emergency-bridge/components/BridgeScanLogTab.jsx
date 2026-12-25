"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  BellRing,
  ExternalLink,
  MapPin,
  MessageSquare,
  PhoneCall,
  QrCode,
  ScanFace,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveLocationMap } from "@/features/emergency-bridge/components/LiveLocationMap";

export function BridgeScanLogTab({
  logs,
  activeLog,
  selectedLogId,
  onSelectLog,
  saving,
  onTestScan,
}) {
  const t = useTranslations("EmergencyBridge");
  const format = useFormatter();

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-card-heading font-semibold text-foreground">
            {t("scans.title")}
          </h2>
          <p className="mt-0.5 text-caption text-muted-foreground">
            {t("scans.subtitle")}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={saving}
          className="gap-1.5 rounded-xl"
          onClick={onTestScan}
        >
          <BellRing aria-hidden="true" className="size-3.5" />
          {t("scans.simulateScan")}
        </Button>
      </div>

      {logs.length ? (
        <div className="space-y-4">
          {activeLog && (
            <LiveLocationMap
              lat={activeLog.latitude}
              lng={activeLog.longitude}
              label={activeLog.locationLabel}
              accuracyMeters={activeLog.accuracyMeters}
              openMapLabel={t("gps.openMap")}
              heightClass="h-44"
            />
          )}
          <div className="space-y-3">
            {logs.map((scan) => (
              <article
                key={scan.id}
                onClick={() =>
                  typeof scan.latitude === "number" && onSelectLog(scan.id)
                }
                className={`cursor-pointer space-y-2.5 rounded-xl border p-4 transition-colors ${
                  selectedLogId === scan.id
                    ? "border-primary bg-primary-soft/25"
                    : "border-border bg-surface hover:border-primary/40"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold ${
                          scan.source === "ai_photo_id"
                            ? "bg-destructive/12 text-destructive"
                            : "bg-primary-soft text-primary"
                        }`}
                      >
                        {scan.source === "ai_photo_id" ? (
                          <>
                            <ScanFace aria-hidden="true" className="size-3" />
                            {t("scans.sourcePhoto")}
                          </>
                        ) : (
                          <>
                            <QrCode aria-hidden="true" className="size-3" />
                            {t("scans.sourceQr")}
                          </>
                        )}
                      </span>
                      <p className="text-xs font-bold text-foreground">
                        {scan.locationLabel || scan.situation}
                      </p>
                    </div>
                    <p className="text-[0.72rem] text-muted-foreground">
                      {format.dateTime(new Date(scan.createdAt), "short")} ·{" "}
                      {format.dateTime(new Date(scan.createdAt), "time")}
                      {typeof scan.latitude === "number" &&
                      typeof scan.longitude === "number"
                        ? ` · ${scan.latitude.toFixed(4)}° N, ${scan.longitude.toFixed(4)}° E`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {scan.mapsUrl && (
                      <a
                        href={scan.mapsUrl}
                        {...(scan.mapsUrl.startsWith("geo:")
                          ? {}
                          : { target: "_blank", rel: "noopener noreferrer" })}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[0.72rem] font-semibold text-primary hover:bg-primary-soft/30"
                      >
                        <MapPin aria-hidden="true" className="size-3" />
                        {t("gps.openMap")}
                        {!scan.mapsUrl.startsWith("geo:") && (
                          <ExternalLink aria-hidden="true" className="size-3" />
                        )}
                      </a>
                    )}
                    <Badge variant={scan.notified ? "secondary" : "outline"}>
                      {scan.notified
                        ? t("scans.familyAlerted")
                        : t("scans.silentScan")}
                    </Badge>
                  </div>
                </div>

                {scan.channels?.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-2.5">
                    {scan.channels.map((ch, idx) => (
                      <span
                        key={`${scan.id}-${idx}`}
                        className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-secondary-surface px-2.5 py-1 text-[0.72rem]"
                      >
                        <span className="font-semibold text-foreground">
                          {ch.contactName}
                        </span>
                        {ch.inAppStatus === "delivered" && (
                          <span className="inline-flex items-center gap-0.5 text-primary">
                            <BellRing aria-hidden="true" className="size-3" />
                            {t("dispatch.inAppShort")}
                          </span>
                        )}
                        {(ch.externalSms === "not_supported_self_hosted" ||
                          ch.smsStatus === "not_supported_self_hosted") && (
                          <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                            <MessageSquare aria-hidden="true" className="size-3" />
                            {t("dispatch.noSmsShort")}
                          </span>
                        )}
                        {(ch.externalPhoneCall === "manual_device_dialer_only" ||
                          ch.callStatus === "manual_device_dialer_only") && (
                          <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                            <PhoneCall aria-hidden="true" className="size-3" />
                            {t("dispatch.manualCallShort")}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-caption text-muted-foreground">
          {t("scans.empty")}
        </div>
      )}
    </section>
  );
}
