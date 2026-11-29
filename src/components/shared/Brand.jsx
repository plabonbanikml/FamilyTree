import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Network } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }) {
  const t = useTranslations("Common");
  return (
    <Link
      href="/"
      aria-label={t("brandHome")}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 items-center gap-3 rounded-md font-semibold",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Network aria-hidden="true" className="size-6" />
      </span>
      {!compact && (
        <span className="text-card-heading">
          FamilyTree
          <span className="ml-1 text-brand-accent" aria-hidden="true">
            .
          </span>
        </span>
      )}
    </Link>
  );
}
