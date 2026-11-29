import { cn } from "@/lib/utils";

export function SectionHeader({ title, description, actions, id, className }) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="max-w-2xl">
        <h2 id={id} className="text-section font-semibold">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-muted-foreground">{description}</p>
        )}
      </div>
      {actions}
    </header>
  );
}
