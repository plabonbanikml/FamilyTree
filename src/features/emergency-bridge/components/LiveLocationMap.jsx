"use client";

import { Copy, ExternalLink, MapPin, Navigation } from "lucide-react";
import { toast } from "sonner";
import { buildLocationUri } from "@/features/emergency-bridge/data/bridgeSeed";

export function LiveLocationMap({
  lat,
  lng,
  label = "",
  accuracyMeters = null,
  openMapLabel = "Open Map",
  heightClass = "h-40",
}) {
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    Number.isNaN(lat) ||
    Number.isNaN(lng)
  ) {
    return null;
  }

  const locationUri = buildLocationUri(lat, lng);
  const coordsText = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

  async function copyCoords() {
    try {
      await navigator.clipboard.writeText(coordsText);
      toast.success(coordsText);
    } catch {
      toast.info(coordsText);
    }
  }

  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      {/* Self-hosted offline-safe coordinate preview (zero external map/tile requests) */}
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden bg-secondary-surface/70 px-4 text-center ${heightClass}`}
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-card/30 via-transparent to-card/70"
        />

        <span className="relative z-10 flex size-11 items-center justify-center rounded-full border-2 border-card bg-destructive/15 text-destructive shadow-sm ring-4 ring-destructive/10">
          <MapPin aria-hidden="true" className="size-5" />
        </span>

        <div className="relative z-10 mt-2.5 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-border bg-card/95 px-3 py-1 text-[0.72rem] font-semibold text-foreground shadow-xs">
          <span className="size-2 rounded-full bg-destructive" />
          <span className="font-mono tabular-nums">
            {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
          </span>
          {accuracyMeters ? (
            <span className="text-muted-foreground">±{accuracyMeters}m</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3 py-2 text-[0.72rem]">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
          <Navigation aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {label || coordsText}
          </span>
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={copyCoords}
            className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground"
          >
            <Copy aria-hidden="true" className="size-3" />
            {coordsText}
          </button>
          {locationUri && (
            <a
              href={locationUri}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
            >
              {openMapLabel}
              <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
