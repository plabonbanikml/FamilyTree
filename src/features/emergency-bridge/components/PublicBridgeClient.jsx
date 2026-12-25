"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, ScanFace, ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";

export function PublicBridgeClient({ token }) {
  const t = useTranslations("EmergencyBridge");
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch(`/api/emergency-bridge/public/${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!alive) return;
        if (!res.ok) {
          setCard(null);
        } else {
          const data = await res.json();
          setCard(data?.id ? data : null);
        }
      })
      .catch(() => {
        if (alive) setCard(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-caption font-bold text-primary">
          <ShieldAlert aria-hidden="true" className="size-4 text-destructive" />
          FamilyTree · Emergency Bridge
        </span>
        <Link
          href="/emergency-bridge"
          className="inline-flex items-center gap-1 text-timestamp font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          {t("responder.backToApp")}
        </Link>
      </div>

      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
      ) : card ? (
        <>
          <ResponderCardPreview card={card} publicMode source="qr_scan" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-xs">
            <span className="text-muted-foreground">{t("photoId.noQrPrompt")}</span>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 rounded-xl text-xs"
            >
              <Link href="/bridge/identify">
                <ScanFace className="size-3.5 text-primary" />
                {t("photoId.openPortalShort")}
              </Link>
            </Button>
          </div>
        </>
      ) : (
        <section className="rounded-2xl border border-border bg-card p-8 text-center">
          <ShieldAlert className="mx-auto size-9 text-destructive" />
          <h1 className="mt-3 text-section font-bold text-foreground">
            {t("responder.invalidTokenTitle")}
          </h1>
          <p className="mt-2 text-caption text-muted-foreground">
            {t("responder.invalidTokenDesc")}
          </p>
          <Button asChild size="sm" className="mt-4 gap-1.5 rounded-xl">
            <Link href="/bridge/identify">
              <ScanFace className="size-4" />
              {t("photoId.openPortal")}
            </Link>
          </Button>
        </section>
      )}
    </main>
  );
}
