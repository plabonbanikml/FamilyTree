"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CheckCircle2, Circle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { Progress } from "@/components/ui/progress";

const TRUST_STEPS = [
  {
    key: "profileComplete",
    labelKey: "trust.stepProfile",
    pts: 25,
    href: "/profile",
  },
  {
    key: "kycVerified",
    labelKey: "trust.stepKyc",
    pts: 45,
    href: "/settings",
  },
  {
    key: "vaultActive",
    labelKey: "trust.stepVault",
    pts: 30,
    href: "/death-vault",
  },
];

export function TrustStatusCard({ trust, trustState }) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();

  return (
    <section className="space-y-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-caption font-semibold text-foreground">
          {t("trust.yourStatusTitle")}
        </h2>
        {trust.tier !== "unverified" ? (
          <VerifiedBadge tier={trust.tier} showLabel />
        ) : (
          <span className="rounded-full bg-secondary-surface px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground">
            {t("trust.unverifiedBadge")}
          </span>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between text-timestamp text-muted-foreground">
          <span>
            {t("trust.pointsLabel", {
              points: format.number(trust.points),
            })}
          </span>
          <span>{t("trust.pointsOutOf", { total: format.number(100) })}</span>
        </div>
        <Progress value={trust.points} className="mt-1.5 h-2" />
      </div>

      <ul className="space-y-2 border-t border-border/75 pt-3">
        {TRUST_STEPS.map((step) => {
          const done = trustState[step.key];
          return (
            <li
              key={step.key}
              className="flex items-center justify-between gap-2 text-timestamp"
            >
              <Link
                href={step.href}
                className="flex min-w-0 items-center gap-2 rounded-md transition-colors hover:text-primary"
              >
                {done ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-4 shrink-0 text-success"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground/60"
                  />
                )}
                <span
                  className={`truncate ${
                    done ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {t(step.labelKey)}
                </span>
              </Link>
              <span
                className={`shrink-0 font-semibold ${
                  done ? "text-success" : "text-primary"
                }`}
              >
                +{format.number(step.pts)}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="rounded-xl bg-secondary-surface/80 p-2.5 text-[0.72rem] leading-relaxed text-muted-foreground">
        {trust.discoverableInFeed
          ? t("trust.eligibleNote")
          : t("trust.notEligibleNote")}
      </p>
    </section>
  );
}
