"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Clock, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FriendCard } from "@/features/friends/components/FriendCard";

export function FriendRequestsSection({
  incoming,
  outgoing,
  hasIncoming,
  busyId,
  onAccept,
  onDecline,
  onCancel,
}) {
  const t = useTranslations("Friends");
  const format = useFormatter();

  return (
    <div className="space-y-6">
      <section className="space-y-3.5">
        <h2 className="text-section font-semibold tracking-tight text-foreground">
          {t("tabs.incoming", { count: format.number(incoming.length) })}
        </h2>
        {incoming.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {incoming.map((request) => (
              <FriendCard
                key={request.connectionId}
                person={request}
                subtitle={t("incomingNote")}
              >
                <div className="mt-3.5 space-y-1.5">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === request.connectionId}
                    className="h-9 w-full rounded-xl text-caption font-semibold"
                    onClick={() => onAccept(request)}
                  >
                    <UserCheck aria-hidden="true" className="size-3.5" />
                    {t("accept")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busyId === request.connectionId}
                    className="h-8 w-full rounded-xl text-caption"
                    onClick={() => onDecline(request)}
                  >
                    <X aria-hidden="true" className="size-3.5" />
                    {t("decline")}
                  </Button>
                </div>
              </FriendCard>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-caption text-muted-foreground">
            {hasIncoming ? t("noMatches") : t("noRequests")}
          </div>
        )}
      </section>

      {outgoing.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="flex items-center gap-2 text-section font-semibold tracking-tight text-foreground">
            <Clock aria-hidden="true" className="size-4 text-muted-foreground" />
            {t("tabs.outgoing", { count: format.number(outgoing.length) })}
          </h2>
          <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {outgoing.map((request) => (
              <FriendCard
                key={request.connectionId}
                person={request}
                subtitle={t("pendingLabel")}
                hoverShadow={false}
              >
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busyId === request.connectionId}
                  className="mt-3.5 h-8 w-full rounded-xl text-caption"
                  onClick={() => onCancel(request)}
                >
                  <X aria-hidden="true" className="size-3.5" />
                  {t("cancelRequest")}
                </Button>
              </FriendCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
