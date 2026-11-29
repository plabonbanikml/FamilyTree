import { FolderHeart } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title = "Nothing here yet",
  description = "New memories will appear here.",
  icon: Icon = FolderHeart,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-lg border border-dashed p-6 text-center",
        className,
      )}
    >
      <span className="mb-4 rounded-lg bg-primary-soft p-3 text-primary">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <h3 className="text-card-heading font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
