"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QrCodeGraphic({ value, label, downloadLabel, fileName }) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#1f1233",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value]);

  function handleDownload() {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${fileName || "emergency-qr"}.png`;
    link.click();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex size-48 items-center justify-center overflow-hidden rounded-2xl border bg-white p-2 shadow-sm">
        {dataUrl ? (
          <Image
            src={dataUrl}
            alt={label}
            width={184}
            height={184}
            unoptimized
            className="size-full object-contain"
          />
        ) : (
          <div className="size-40 animate-pulse rounded-lg bg-muted" />
        )}
      </div>
      {downloadLabel && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!dataUrl}
          onClick={handleDownload}
        >
          <Download aria-hidden="true" className="size-3.5" />
          {downloadLabel}
        </Button>
      )}
    </div>
  );
}
