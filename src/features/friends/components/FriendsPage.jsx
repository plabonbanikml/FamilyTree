"use client";

import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertCircle,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FriendSuggestionsSection } from "@/features/friends/components/FriendSuggestionsSection";
import { FriendRequestsSection } from "@/features/friends/components/FriendRequestsSection";
import { MyFriendsSection } from "@/features/friends/components/MyFriendsSection";
import { useFriendsWorkspace } from "@/features/friends/hooks/useFriendsWorkspace";

export function FriendsPage() {
  const t = useTranslations("Friends");
  const sf = useTranslations("SocialFeed");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const ws = useFriendsWorkspace();

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {/* Control Strip */}
      <section className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label={t("title")}
          className="flex flex-wrap items-center gap-1.5"
        >
          {[
            { key: "suggestions", label: t("tabs.suggestions") },
            {
              key: "requests",
              label: t("tabs.requests", {
                count: format.number(ws.totalRequests),
              }),
            },
            {
              key: "myFriends",
              label: t("tabs.myFriends", {
                count: format.number(ws.friends.length),
              }),
            },
          ].map((item) => (
            <Button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={ws.section === item.key}
              size="sm"
              variant={ws.section === item.key ? "default" : "ghost"}
              className="h-9 rounded-xl px-3.5 text-caption"
              onClick={() => ws.setSection(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-wrap items-center gap-1">
            {["all", "golden", "blue"].map((key) => (
              <Button
                key={key}
                type="button"
                aria-pressed={ws.badgeFilter === key}
                size="sm"
                variant={ws.badgeFilter === key ? "secondary" : "ghost"}
                className="h-8 rounded-full px-3 text-timestamp"
                onClick={() => ws.setBadgeFilter(key)}
              >
                {t(`filters.${key}`)}
              </Button>
            ))}
          </div>

          <label className="relative block w-full min-w-0 sm:w-64 sm:flex-none">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              value={ws.query}
              onChange={(e) => ws.setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-9 w-full rounded-full bg-secondary-surface/80 pl-9 text-caption"
            />
          </label>
        </div>
      </section>

      <p className="flex items-center gap-2 px-1 text-timestamp text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <span>{t("boundaryNotice")}</span>
      </p>

      {ws.effectiveError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("loadError")}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => ws.loadFriends()}
          >
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("retry")}
          </Button>
        </div>
      )}

      {ws.effectiveLoading &&
      ws.friends.length === 0 &&
      ws.incoming.length === 0 &&
      ws.suggestions.length === 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-border bg-card"
            />
          ))}
        </div>
      ) : null}

      {!ws.effectiveLoading && ws.section === "suggestions" && (
        <FriendSuggestionsSection
          people={ws.filteredSuggestions}
          hasSuggestions={ws.suggestions.length > 0}
          badgeFilter={ws.badgeFilter}
          busyId={ws.busyId}
          onRequest={(person) =>
            ws.mutate(
              { action: "request", targetUserId: person.userId },
              person.userId,
              () =>
                toast.success(
                  sf("trust.connectedToast", { name: person.name })
                )
            )
          }
        />
      )}

      {!ws.effectiveLoading && ws.section === "requests" && (
        <FriendRequestsSection
          incoming={ws.filteredIncoming}
          outgoing={ws.filteredOutgoing}
          hasIncoming={ws.incoming.length > 0}
          busyId={ws.busyId}
          onAccept={(request) =>
            ws.mutate(
              { action: "accept", connectionId: request.connectionId },
              request.connectionId,
              () => toast.success(t("requestAccepted", { name: request.name }))
            )
          }
          onDecline={(request) =>
            ws.mutate(
              { action: "decline", connectionId: request.connectionId },
              request.connectionId,
              () => toast.info(t("requestDeclined"))
            )
          }
          onCancel={(request) =>
            ws.mutate(
              { action: "cancel", connectionId: request.connectionId },
              request.connectionId,
              () => toast.info(t("requestCancelled"))
            )
          }
        />
      )}

      {!ws.effectiveLoading && ws.section === "myFriends" && (
        <MyFriendsSection
          friends={ws.filteredFriends}
          hasFriends={ws.friends.length > 0}
          busyId={ws.busyId}
          onRemove={(friend) =>
            ws.mutate(
              { action: "remove", connectionId: friend.connectionId },
              friend.connectionId,
              () => toast.info(t("friendRemoved"))
            )
          }
        />
      )}
    </main>
  );
}
