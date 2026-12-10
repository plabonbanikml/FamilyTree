"use client";

import { ExternalLink, MapPin, Navigation } from "lucide-react";
import { buildGoogleMapsUrl } from "@/features/emergency-bridge/data/bridgeSeed";

export function LiveLocationMap({
  lat,
  lng,
  label = "",
  accuracyMeters = null,
  openMapLabel = "Open Map",
  heightClass = "h-44",
}) {
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }

  const delta = 0.008;
  const bbox = `${(lng - delta).toFixed(6)},${(lat - delta).toFixed(6)},${(lng + delta).toFixed(6)},${(lat + delta).toFixed(6)}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(6)},${lng.toFixed(6)}`;
  const googleMapsUrl = buildGoogleMapsUrl(lat, lng);

  return (
    <div className="overflow-hidden rounded-xl border border-sky-200/80 bg-white shadow-2xs dark:border-sky-900/50">
      <div className={`relative w-full bg-secondary-surface ${heightClass}`}>
        <iframe
          title={label || `Emergency GPS Map (${lat.toFixed(4)}, ${lng.toFixed(4)})`}
          src={osmEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="size-full border-0"
        />
        <div className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-foreground shadow-sm backdrop-blur-sm">
          <span className="size-2 animate-pulse rounded-full bg-red-600" />
          <MapPin className="size-3 text-red-600" />
          <span className="font-mono">
            {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
          </span>
          {accuracyMeters ? <span className="text-muted-foreground">±{accuracyMeters}m</span> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-background/80 px-3 py-2 text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-foreground">
          <Navigation className="size-3 shrink-0 text-sky-600" />
          <span className="truncate">{label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`}</span>
        </span>
        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
          >
            {openMapLabel}
            <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}
