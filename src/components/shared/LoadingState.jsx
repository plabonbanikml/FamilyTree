"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({
  label,
  skeleton = false,
}) {
  const t = useTranslations("Common");
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-lg border p-6"
    >
      <span className="flex items-center gap-3 text-muted-foreground">
        <LoaderCircle
          aria-hidden="true"
          className="size-5 motion-safe:animate-spin"
        />
        {label ?? t("loading")}
      </span>
      {skeleton && (
        <div aria-hidden="true" className="space-y-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      )}
    </div>
  );
}
