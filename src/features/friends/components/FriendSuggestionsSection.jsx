"use client";

import { useFormatter, useTranslations } from "next-intl";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { FriendCard } from "@/features/friends/components/FriendCard";

export function FriendSuggestionsSection({
  people,
  hasSuggestions,
  badgeFilter,
  busyId,
  onRequest,
}) {
  const t = useTranslations("Friends");
  const sf = useTranslations("SocialFeed");
  const format = useFormatter();

  return (
    <section className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-section font-semibold tracking-tight text-foreground">
          {t("tabs.suggestions")}
        </h2>
        {badgeFilter !== "all" && <VerifiedBadge tier={badgeFilter} showLabel />}
      </div>

      {people.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {people.map((person) => (
            <FriendCard
              key={person.userId}
              person={person}
              subtitle={t("pointsLabel", {
                points: format.number(person.points ?? 70),
              })}
            >
              <Button
                type="button"
                size="sm"
                disabled={busyId === person.userId}
                className="mt-3.5 h-9 w-full rounded-xl text-caption font-semibold"
                onClick={() => onRequest(person)}
              >
                <UserPlus aria-hidden="true" className="size-3.5" />
                {sf("trust.connectFeedOnly")}
              </Button>
            </FriendCard>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-caption text-muted-foreground">
          {hasSuggestions ? t("noMatches") : t("noSuggestions")}
        </div>
      )}
    </section>
  );
}
