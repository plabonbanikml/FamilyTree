"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({
  title = "Something went wrong",
  description = "Please try again.",
  onRetry,
  retrying = false,
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger bg-danger-soft p-6"
    >
      <CircleAlert aria-hidden="true" className="mb-3 size-6 text-danger" />
      <h3 className="text-card-heading font-semibold text-danger">{title}</h3>
      <p className="mt-2 text-foreground">{description}</p>
      {onRetry && (
        <Button
          className="mt-4"
          variant="outline"
          onClick={onRetry}
          loading={retrying}
        >
          Try again
        </Button>
      )}
    </div>
  );
}
