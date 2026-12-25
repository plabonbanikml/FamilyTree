"use client";

import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function ErrorState({
  title,
  description,
  onRetry,
  retrying = false,
}) {
  const t = useTranslations("Common");
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger bg-danger-soft p-6"
    >
      <CircleAlert aria-hidden="true" className="mb-3 size-6 text-danger" />
      <h3 className="text-card-heading font-semibold text-danger">{title ?? t("errorTitle")}</h3>
      <p className="mt-2 text-foreground">{description ?? t("errorDescription")}</p>
      {onRetry && (
        <Button
          className="mt-4"
          variant="outline"
          onClick={onRetry}
          loading={retrying}
        >
          {t("retry")}
        </Button>
      )}
    </div>
  );
}
