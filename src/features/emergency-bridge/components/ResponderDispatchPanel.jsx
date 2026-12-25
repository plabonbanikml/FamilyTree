"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  BellRing,
  CheckCircle2,
  Loader2,
  MessageSquare,
  PhoneCall,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function ResponderDispatchPanel({
  dispatchResult,
  dispatching,
  onDispatch,
}) {
  const t = useTranslations("EmergencyBridge");
  const format = useFormatter();

  return (
    <div className="space-y-3 border-t border-border pt-4">
      {dispatchResult ? (
        <div className="space-y-2.5 rounded-xl border border-success/35 bg-success-soft p-3.5">
          <p
            role="status"
            className="flex items-center gap-1.5 text-xs font-bold text-success"
          >
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            {t("dispatch.inAppSummary", {
              count: format.number(dispatchResult.inAppRecipientsCount || 0),
            })}
          </p>

          <p className="text-[0.72rem] text-muted-foreground">
            {t("dispatch.noExternalCarrierNote")}
          </p>

          <div className="space-y-1.5">
            {(dispatchResult.channels || []).map((ch, idx) => (
              <div
                key={`${ch.contactName}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-[0.72rem]"
              >
                <span className="font-semibold text-foreground">
                  {ch.contactName}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ch.inAppStatus === "delivered" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary">
                      <BellRing aria-hidden="true" className="size-3" />
                      {t("dispatch.inAppDelivered")}
                    </span>
                  )}
                  {(ch.externalSms === "not_supported_self_hosted" ||
                    ch.smsStatus === "not_supported_self_hosted") && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2 py-0.5 font-medium text-muted-foreground">
                      <MessageSquare aria-hidden="true" className="size-3" />
                      {t("dispatch.externalSmsDisabled")}
                    </span>
                  )}
                  {(ch.externalPhoneCall === "manual_device_dialer_only" ||
                    ch.callStatus === "manual_device_dialer_only") && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary-surface px-2 py-0.5 font-medium text-muted-foreground">
                      <PhoneCall aria-hidden="true" className="size-3" />
                      {t("dispatch.manualDialerOnly")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onDispatch}
            disabled={dispatching}
            className="h-8 w-full rounded-lg bg-card text-xs"
          >
            {t("dispatch.resendUpdate")}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="destructive"
          disabled={dispatching}
          className="w-full gap-1.5 rounded-xl"
          onClick={onDispatch}
        >
          {dispatching ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <BellRing aria-hidden="true" className="size-4" />
          )}
          {dispatching
            ? t("dispatch.sending")
            : t("dispatch.triggerButton")}
        </Button>
      )}
      <p className="text-center text-timestamp text-muted-foreground">
        {t("responder.privacyFooter")}
      </p>
    </div>
  );
}
