"use client";

import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";

export function FriendCard({
  person,
  subtitle,
  hoverShadow = true,
  children,
}) {
  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs ${
        hoverShadow ? "transition-shadow hover:shadow-md" : ""
      }`}
    >
      <div className="relative flex flex-col items-center justify-center bg-gradient-to-br from-primary-soft/80 via-card to-brand-accent-soft/50 px-4 py-6">
        <div className="absolute right-2.5 top-2.5">
          <VerifiedBadge tier={person.badge} />
        </div>
        <MemberAvatar
          person={{
            name: person.name,
            initials: person.initials,
            avatar: person.avatar,
          }}
          className="size-16 border-2 border-card text-lg shadow-sm"
          sizes="64px"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div className="text-center">
          <h3 className="truncate text-nav font-semibold text-foreground">
            {person.name}
          </h3>
          <p className="mt-0.5 text-[0.72rem] text-muted-foreground">
            {subtitle}
          </p>
        </div>
        {children}
      </div>
    </article>
  );
}
