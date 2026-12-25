"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ArrowRight, ShieldCheck, UserPlus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { Button } from "@/components/ui/button";

export function VerifiedSuggestionsCard({
  suggestions,
  pendingTargetIds,
  connectingId,
  onConnect,
}) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();

  return (
    <section className="space-y-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
          <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
          {t("trust.suggestionsTitle")}
        </h2>
        <Link
          href="/friends"
          className="inline-flex shrink-0 items-center gap-1 text-timestamp font-semibold text-primary hover:underline"
        >
          {t("trust.openFriends")}
          <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </div>
      <p className="text-[0.72rem] leading-relaxed text-muted-foreground">
        {t("trust.socialFeedOnlyNotice")}
      </p>

      {suggestions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-secondary-surface/40 p-4 text-center text-timestamp text-muted-foreground">
          {t("trust.noSuggestions")}
        </p>
      ) : (
        <div className="space-y-2.5">
          {suggestions.map((person) => {
            const isPending = pendingTargetIds.includes(person.userId);
            return (
              <div
                key={person.userId}
                className="flex items-start gap-3 rounded-xl border border-border/75 bg-surface p-2.5"
              >
                <MemberAvatar
                  person={{
                    name: person.name,
                    initials: person.initials,
                    avatar: person.avatar,
                  }}
                  className="size-10"
                  sizes="40px"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-caption font-semibold text-foreground">
                      {person.name}
                    </p>
                    <VerifiedBadge tier={person.badge} />
                  </div>
                  <p className="truncate text-[0.7rem] text-muted-foreground">
                    {t("trust.pointsLabel", {
                      points: format.number(person.points ?? 70),
                    })}
                  </p>

                  <Button
                    type="button"
                    size="sm"
                    variant={isPending ? "secondary" : "outline"}
                    disabled={isPending || connectingId === person.userId}
                    onClick={() => onConnect(person)}
                    className={`mt-2 h-7 w-full rounded-lg text-[0.72rem] ${
                      isPending ? "bg-success-soft text-success" : ""
                    }`}
                  >
                    <UserPlus aria-hidden="true" className="size-3" />
                    {isPending
                      ? t("trust.requestSent")
                      : t("trust.connectFeedOnly")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
