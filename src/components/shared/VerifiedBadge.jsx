"use client";

import { useTranslations } from "next-intl";
import { BadgeCheck, Crown } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function VerifiedBadge({ tier, showLabel = false }) {
  const t = useTranslations("SocialFeed");
  if (tier !== "blue" && tier !== "golden") return null;

  const isGolden = tier === "golden";
  const label = isGolden ? t("trust.goldenBadge") : t("trust.blueBadge");
  const hint = isGolden ? t("trust.goldenHint") : t("trust.blueHint");

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold ${
            showLabel ? "px-2 py-0.5 text-[0.7rem]" : "p-0.5"
          } ${
            isGolden
              ? "bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/35 dark:text-amber-300"
              : "bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/30 dark:text-sky-300"
          }`}
          aria-label={label}
        >
          {isGolden ? (
            <Crown aria-hidden="true" className="size-3.5" />
          ) : (
            <BadgeCheck aria-hidden="true" className="size-3.5" />
          )}
          {showLabel && <span>{label}</span>}
        </span>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}
