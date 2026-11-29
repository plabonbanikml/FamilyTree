"use client";

import { useState } from "react";
import { Info, CircleCheck } from "lucide-react";
import { toast } from "sonner";
import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";

export function FeedbackPreview() {
  const [progress, setProgress] = useState(50);
  const [recovered, setRecovered] = useState(false);
  return (
    <PreviewSection
      id="feedback"
      title="Clarity at every step"
      description="Give people context while loading, when something is empty, and when a little help is needed."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Alert className="border-information bg-information-soft text-information">
            <Info aria-hidden="true" />
            <AlertTitle>Only your family, by design</AlertTitle>
            <AlertDescription className="text-information">
              This preview uses fictional data. Privacy and authorization will
              be implemented with the backend.
            </AlertDescription>
          </Alert>
          <EmptyState
            title="The first memory starts here"
            description="A photo, a favorite recipe, or a story from home."
            action={
              <Button
                variant="outline"
                onClick={() => toast("Memory creation is a future feature.")}
              >
                Sample action
              </Button>
            }
          />
          {recovered ? (
            <Alert className="border-success bg-success-soft text-success">
              <CircleCheck aria-hidden="true" />
              <AlertTitle>Recovery state preview</AlertTitle>
              <AlertDescription className="text-success">
                The demo is showing its recovered state.
              </AlertDescription>
              <Button
                variant="ghost"
                className="mt-3"
                onClick={() => setRecovered(false)}
              >
                Show error again
              </Button>
            </Alert>
          ) : (
            <ErrorState
              title="We couldn’t load this memory"
              description="A sample error with a clear way to try again."
              onRetry={() => setRecovered(true)}
            />
          )}
        </div>
        <div className="space-y-6">
          <LoadingState skeleton />
          <div className="space-y-4 rounded-lg border bg-surface p-6">
            <div className="flex justify-between gap-4">
              <h3 className="text-card-heading font-semibold">
                Progress preview
              </h3>
              <span className="text-nav text-muted-foreground">
                {progress}%
              </span>
            </div>
            <Progress value={progress} aria-label="Sample progress" />
            <Button
              variant="outline"
              onClick={() => setProgress(progress >= 100 ? 0 : progress + 25)}
            >
              {progress >= 100 ? "Reset progress" : "Advance progress"}
            </Button>
          </div>
          <div className="space-y-4 rounded-lg border bg-surface p-6">
            <h3 className="text-card-heading font-semibold">
              A brief confirmation
            </h3>
            <p className="text-muted-foreground">
              Toasts acknowledge actions without interrupting the page.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() =>
                  toast.success("Preview saved", {
                    description: "This is a local demonstration.",
                  })
                }
              >
                Success toast
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  toast.error("Unable to save preview", {
                    description: "Try again when you are ready.",
                  })
                }
              >
                Error toast
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PreviewSection>
  );
}
