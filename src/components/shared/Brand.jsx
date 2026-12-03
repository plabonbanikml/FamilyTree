import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { BRAND_ICON_SRC } from "@/config/brand";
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
      <Image src={BRAND_ICON_SRC} width={40} height={40} alt="" aria-hidden="true" unoptimized className="size-10 shrink-0 rounded-lg" />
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
