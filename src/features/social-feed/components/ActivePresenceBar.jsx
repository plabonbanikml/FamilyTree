"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MessagesSquare } from "lucide-react";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";

const PRESENCE_MEMBERS = [
  {
    id: "pr-1",
    name: "Amina Rahman",
    shortName: "Amina",
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    badge: "golden",
    online: true,
    lastSeen: null,
  },
  {
    id: "pr-2",
    name: "Tariq Rahman",
    shortName: "Tariq",
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    badge: "golden",
    online: true,
    lastSeen: null,
  },
  {
    id: "pr-3",
    name: "Nuhash",
    shortName: "Nuhash",
    avatar: "/images/family/Nuhash_humayun_gen4.png",
    badge: "blue",
    online: true,
    lastSeen: null,
  },
  {
    id: "pr-4",
    name: "Rafiq Hasan",
    shortName: "Rafiq",
    avatar: "/images/family/Ahsan_Habib_gen3.jpg",
    badge: "golden",
    online: true,
    lastSeen: null,
  },
  {
    id: "pr-5",
    name: "Farah Karim",
    shortName: "Farah",
    avatar: "/images/family/Guliketin_gen3.png",
    badge: "blue",
    online: false,
    lastSeen: "15m",
  },
  {
    id: "pr-6",
    name: "Jalal Uddin",
    shortName: "Jalal",
    avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
    badge: "golden",
    online: false,
    lastSeen: "1h",
  },
];

export function ActivePresenceBar() {
  const t = useTranslations("SocialFeed");
  const [myActive, setMyActive] = useState(true);
  const onlineCount =
    PRESENCE_MEMBERS.filter((m) => m.online).length + (myActive ? 1 : 0);

  return (
    <section
      aria-label={t("presence.sectionLabel")}
      className="rounded-2xl border border-border bg-card px-4 py-3.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-2.5 animate-pulse rounded-full bg-success"
          />
          <h2 className="text-caption font-semibold text-foreground">
            {t("presence.title", { count: onlineCount })}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setMyActive((v) => !v)}
          aria-pressed={myActive}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-medium transition-colors ${
            myActive
              ? "border-success/35 bg-success-soft text-success"
              : "border-border bg-muted text-muted-foreground"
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

      <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {PRESENCE_MEMBERS.map((member) => (
          <Link
            key={member.id}
            href="/messages"
            className="group flex shrink-0 items-center gap-2.5 rounded-xl border border-border/75 bg-background/70 px-3 py-2 transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
          >
            <div className="relative size-9 shrink-0">
              <div className="relative size-9 overflow-hidden rounded-full border border-border">
                <Image
                  src={member.avatar}
                  alt={member.name}
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <span
                aria-hidden="true"
                className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card ${
                  member.online ? "bg-success" : "bg-muted-foreground/45"
                }`}
              />
            </div>

            <div className="min-w-0">
              <p className="flex items-center gap-1 text-caption font-semibold text-foreground">
                <span className="truncate">{member.shortName}</span>
                <VerifiedBadge tier={member.badge} />
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                {member.online
                  ? t("presence.activeNow")
                  : t("presence.recent", { time: member.lastSeen })}
              </p>
            </div>

            <MessagesSquare
              aria-hidden="true"
              className="ml-1 size-3.5 text-muted-foreground/60 transition-colors group-hover:text-primary"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
