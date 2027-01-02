"use client";

import { useFormatter, useTranslations } from "next-intl";
import { MessagesSquare, Network } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";

export function ActivePresenceBar({
  members = [],
  loading = false,
  hasSpace = true,
  myActive = true,
  onToggleActive,
}) {
  const t = useTranslations("SocialFeed");
  const format = useFormatter();

  const totalCount = members.length + (myActive ? 1 : 0);

  return (
    <section
      aria-label={t("presence.sectionLabel")}
      className="rounded-2xl border border-border bg-card px-4 py-3.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-success"
          />
          <h2 className="text-caption font-semibold text-foreground">
            {t("presence.title", { count: format.number(totalCount) })}
          </h2>
        </div>

        <button
          type="button"
          onClick={onToggleActive}
          aria-pressed={myActive}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-medium transition-colors ${
            myActive
              ? "border-success/35 bg-success-soft text-success"
              : "border-border bg-secondary-surface text-muted-foreground"
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${
              myActive ? "bg-success" : "bg-muted-foreground"
            }`}
          />
          {myActive ? t("presence.youActive") : t("presence.youAway")}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-14 w-44 shrink-0 animate-pulse rounded-xl border border-border/60 bg-secondary-surface/60"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-secondary-surface/40 px-3.5 py-3 text-caption text-muted-foreground">
          <span>{t(hasSpace ? "presence.emptyHint" : "presence.noSpaceHint")}</span>
          <Link
            href="/family-tree"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <Network aria-hidden="true" className="size-3.5" />
            {t("presence.goToTree")}
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {members.map((member) => {
            const firstName =
              typeof member.name === "string"
                ? member.name.trim().split(/\s+/)[0]
                : member.name;
            return (
              <Link
                key={member.id}
                href={`/messages?userId=${encodeURIComponent(member.id)}`}
                className="group flex shrink-0 items-center gap-2.5 rounded-xl border border-border/75 bg-surface px-3 py-2 transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
              >
                <div className="relative size-9 shrink-0">
                  <FeedAvatar
                    person={{
                      name: member.name,
                      avatar: member.portrait || null,
                    }}
                    className="size-9"
                    sizes="36px"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-success"
                  />
                </div>

                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-caption font-semibold text-foreground">
                    <span className="truncate">{firstName}</span>
                    {member.badge && <VerifiedBadge tier={member.badge} />}
                  </p>
                  <p className="truncate text-[0.7rem] text-muted-foreground">
                    {member.spaceName || t("presence.activeNow")}
                  </p>
                </div>

                <MessagesSquare
                  aria-hidden="true"
                  className="ml-1 size-3.5 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary"
                />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
