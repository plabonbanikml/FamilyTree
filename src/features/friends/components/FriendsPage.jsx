"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Check,
  MessagesSquare,
  Search,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import { VERIFIED_SUGGESTIONS } from "@/features/social-feed/data/verifiedCircle";

const INITIAL_INCOMING_REQUESTS = [
  {
    id: "req-1",
    name: "Nadia Chowdhury",
    avatar: "/images/family/sufia_hayder_gen3.jpg",
    badge: "golden",
    points: 100,
    mutualName: "Amina Rahman",
    mutualCount: 3,
    mutualAvatar: "/images/family/Aysha_foyez_gen2.jpg",
  },
  {
    id: "req-2",
    name: "Sajid Hossain",
    avatar: "/images/family/Abul_hossain_1stgen.jpg",
    badge: "blue",
    points: 70,
    mutualName: "Tariq Mahmud",
    mutualCount: 2,
    mutualAvatar: "/images/family/Humayun_ahmed_gen3.jpg",
  },
];

const INITIAL_FRIENDS = [
  {
    id: "fr-1",
    name: "Tariq Mahmud",
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    badge: "golden",
    points: 100,
    mutualName: "Amina Rahman",
    mutualCount: 5,
    mutualAvatar: "/images/family/Aysha_foyez_gen2.jpg",
  },
  {
    id: "fr-2",
    name: "Sadia Karim",
    avatar: "/images/family/Mamtaz_shahid_gen3.jpg",
    badge: "blue",
    points: 70,
    mutualName: "Tariq Mahmud",
    mutualCount: 2,
    mutualAvatar: "/images/family/Humayun_ahmed_gen3.jpg",
  },
  {
    id: "fr-3",
    name: "Amina Rahman",
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    badge: "golden",
    points: 100,
    mutualName: "Tariq Mahmud",
    mutualCount: 6,
    mutualAvatar: "/images/family/Humayun_ahmed_gen3.jpg",
  },
];

const EXTRA_SUGGESTIONS = [
  {
    id: "vs-anika",
    name: "Anika Sultana",
    avatar: "/images/family/Shawon gen3.png",
    badge: "golden",
    points: 100,
    mutualName: "Amina Rahman",
    mutualCount: 2,
    mutualAvatar: "/images/family/Aysha_foyez_gen2.jpg",
    verifiedFamilyMembers: [],
  },
  {
    id: "vs-nasir",
    name: "Nasir Uddin",
    avatar: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
    badge: "blue",
    points: 70,
    mutualName: "Sadia Karim",
    mutualCount: 1,
    mutualAvatar: "/images/family/Mamtaz_shahid_gen3.jpg",
    verifiedFamilyMembers: [],
  },
];

export function FriendsPage() {
  const t = useTranslations("Friends");
  const sf = useTranslations("SocialFeed");
  const nav = useTranslations("AppNav");

  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("all");

  const [friends, setFriends] = useState(INITIAL_FRIENDS);
  const [incoming, setIncoming] = useState(INITIAL_INCOMING_REQUESTS);
  const [connectedIds, setConnectedIds] = useState([]);
  const [dismissedIds, setDismissedIds] = useState([]);

  const allSuggestions = useMemo(() => {
    const base = [...VERIFIED_SUGGESTIONS, ...EXTRA_SUGGESTIONS].map((p) => ({
      ...p,
      via: null,
    }));
    const mutual = [];
    for (const p of VERIFIED_SUGGESTIONS) {
      if (connectedIds.includes(p.id)) {
        for (const fam of p.verifiedFamilyMembers || []) {
          mutual.push(fam);
        }
      }
    }
    const q = query.trim().toLowerCase();
    return [...base, ...mutual].filter((person) => {
      if (dismissedIds.includes(person.id)) return false;
      if (badgeFilter !== "all" && person.badge !== badgeFilter) return false;
      if (!q) return true;
      return `${person.name} ${person.mutualName || ""}`.toLowerCase().includes(q);
    });
  }, [connectedIds, dismissedIds, badgeFilter, query]);

  const filteredIncoming = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incoming.filter((req) => {
      if (badgeFilter !== "all" && req.badge !== badgeFilter) return false;
      if (!q) return true;
      return `${req.name} ${req.mutualName || ""}`.toLowerCase().includes(q);
    });
  }, [incoming, badgeFilter, query]);

  const filteredFriends = useMemo(() => {
    const q = query.trim().toLowerCase();
    return friends.filter((f) => {
      if (badgeFilter !== "all" && f.badge !== badgeFilter) return false;
      if (!q) return true;
      return `${f.name} ${f.mutualName || ""}`.toLowerCase().includes(q);
    });
  }, [friends, badgeFilter, query]);

  function handleConnect(person) {
    if (connectedIds.includes(person.id)) return;
    setConnectedIds((all) => [...all, person.id]);
    setFriends((all) =>
      all.some((f) => f.id === person.id) ? all : [person, ...all]
    );
    toast.success(sf("trust.connectedToast", { name: person.name }));
  }

  function handleAcceptRequest(req) {
    setIncoming((all) => all.filter((item) => item.id !== req.id));
    setFriends((all) => [req, ...all]);
    toast.success(t("requestAccepted", { name: req.name }));
  }

  function handleDeclineRequest(reqId) {
    setIncoming((all) => all.filter((item) => item.id !== reqId));
    toast.info(t("requestDeclined"));
  }

  function handleRemoveFriend(friendId) {
    setFriends((all) => all.filter((f) => f.id !== friendId));
    setConnectedIds((all) => all.filter((id) => id !== friendId));
    toast.info(t("friendRemoved"));
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {/* Sleek Top Control Strip: Tabs + Badge Filter + Search + Privacy Pill */}
      <section className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label={t("title")} className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "all", label: t("tabs.suggestions") },
            { key: "requests", label: t("tabs.requests", { count: incoming.length }) },
            { key: "myFriends", label: t("tabs.myFriends", { count: friends.length }) },
          ].map((item) => (
            <Button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={section === item.key}
              size="sm"
              variant={section === item.key ? "default" : "ghost"}
              className="h-9 rounded-xl px-3.5 text-caption"
              onClick={() => setSection(item.key)}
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
                aria-pressed={badgeFilter === key}
                size="sm"
                variant={badgeFilter === key ? "secondary" : "ghost"}
                className="h-8 rounded-full px-3 text-timestamp"
                onClick={() => setBadgeFilter(key)}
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
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-9 w-full rounded-full bg-secondary-surface/80 pl-9 text-caption"
            />
          </label>
        </div>
      </section>

      {/* Quiet 1-Line Social-Feed-Only Boundary Note */}
      <p className="flex items-center gap-2 px-1 text-timestamp text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <span>{t("boundaryNotice")}</span>
      </p>

      {/* SECTION 1: INCOMING VERIFIED REQUESTS (Portrait Photo Grid) */}
      {(section === "requests" || (section === "all" && filteredIncoming.length > 0)) && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-section font-semibold tracking-tight text-foreground">
              {t("tabs.requests", { count: filteredIncoming.length })}
            </h2>
          </div>

          {filteredIncoming.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredIncoming.map((req) => (
              <article
                key={req.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-muted">
                  <Image
                    src={req.avatar}
                    alt={req.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 240px"
                    className="object-cover"
                  />
                  <div className="absolute right-2 top-2 rounded-full bg-surface/90 p-0.5 shadow-xs backdrop-blur-xs">
                    <VerifiedBadge tier={req.badge} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3 className="truncate text-nav font-semibold text-foreground">
                      {req.name}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
                      {req.mutualAvatar && (
                        <span className="relative size-4 shrink-0 overflow-hidden rounded-full">
                          <Image src={req.mutualAvatar} alt="" fill sizes="16px" className="object-cover" />
                        </span>
                      )}
                      <span className="truncate">
                        {t("mutualWith", { name: req.mutualName, count: req.mutualCount })}
                      </span>
                    </p>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <Button
                      type="button"
                      size="sm"
                      className="h-9 w-full rounded-xl text-caption font-semibold"
                      onClick={() => handleAcceptRequest(req)}
                    >
                      <UserCheck aria-hidden="true" className="size-3.5" />
                      {t("accept")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-8 w-full rounded-xl text-caption"
                      onClick={() => handleDeclineRequest(req.id)}
                    >
                      <X aria-hidden="true" className="size-3.5" />
                      {t("decline")}
                    </Button>
                  </div>
                </div>
              </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-caption text-muted-foreground">
              {incoming.length > 0 ? t("noMatches") : t("noRequests")}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: VERIFIED SUGGESTIONS (Portrait Photo Grid) */}
      {section === "all" && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-section font-semibold tracking-tight text-foreground">
              {t("tabs.suggestions")}
            </h2>
            {badgeFilter !== "all" && <VerifiedBadge tier={badgeFilter} showLabel />}
          </div>

          {allSuggestions.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {allSuggestions.map((person) => {
              const connected = connectedIds.includes(person.id);
              return (
                <article
                  key={person.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-muted">
                    <Image
                      src={person.avatar}
                      alt={person.name}
                      fill
                      sizes="(max-width: 640px) 50vw, 240px"
                      className="object-cover"
                    />
                    <div className="absolute right-2 top-2 rounded-full bg-surface/90 p-0.5 shadow-xs backdrop-blur-xs">
                      <VerifiedBadge tier={person.badge} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <h3 className="truncate text-nav font-semibold text-foreground">
                        {person.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
                        {person.mutualAvatar && (
                          <span className="relative size-4 shrink-0 overflow-hidden rounded-full">
                            <Image src={person.mutualAvatar} alt="" fill sizes="16px" className="object-cover" />
                          </span>
                        )}
                        <span className="truncate">
                          {t("mutualWith", { name: person.mutualName, count: person.mutualCount })}
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={connected ? "secondary" : "default"}
                        disabled={connected}
                        onClick={() => handleConnect(person)}
                        className={`h-9 w-full rounded-xl text-caption font-semibold ${
                          connected ? "bg-success-soft text-success" : ""
                        }`}
                      >
                        {connected ? (
                          <Check aria-hidden="true" className="size-3.5" />
                        ) : (
                          <UserPlus aria-hidden="true" className="size-3.5" />
                        )}
                        {connected
                          ? sf("trust.connectedInFeed")
                          : sf("trust.connectFeedOnly")}
                      </Button>

                      {!connected && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-8 w-full rounded-xl text-caption"
                          onClick={() => {
                            setDismissedIds((all) => [...all, person.id]);
                            toast.info(t("requestDeclined"));
                          }}
                        >
                          {t("decline")}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-caption text-muted-foreground">
              {t("noMatches")}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: MY VERIFIED FRIENDS */}
      {section === "myFriends" && (
        <section className="space-y-3.5">
          <h2 className="flex items-center gap-2 text-section font-semibold tracking-tight text-foreground">
            <Users aria-hidden="true" className="size-5 text-primary" />
            {t("tabs.myFriends", { count: filteredFriends.length })}
          </h2>

          {filteredFriends.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredFriends.map((friend) => (
                <article
                  key={friend.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-muted">
                    <Image
                      src={friend.avatar}
                      alt={friend.name}
                      fill
                      sizes="(max-width: 640px) 50vw, 240px"
                      className="object-cover"
                    />
                    <div className="absolute right-2 top-2 rounded-full bg-surface/90 p-0.5 shadow-xs backdrop-blur-xs">
                      <VerifiedBadge tier={friend.badge} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <h3 className="truncate text-nav font-semibold text-foreground">
                        {friend.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
                        {friend.mutualAvatar && (
                          <span className="relative size-4 shrink-0 overflow-hidden rounded-full">
                            <Image src={friend.mutualAvatar} alt="" fill sizes="16px" className="object-cover" />
                          </span>
                        )}
                        <span className="truncate">
                          {t("mutualWith", { name: friend.mutualName, count: friend.mutualCount })}
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 flex gap-1.5">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-9 min-w-0 flex-1 rounded-xl px-2 text-caption whitespace-nowrap"
                      >
                        <Link href="/messages" className="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                          <MessagesSquare aria-hidden="true" className="size-3.5 shrink-0" />
                          <span className="truncate">{nav("messages")}</span>
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-9 shrink-0 rounded-xl"
                        onClick={() => handleRemoveFriend(friend.id)}
                        aria-label={t("removeFriend", { name: friend.name })}
                      >
                        <UserMinus
                          aria-hidden="true"
                          className="size-4 text-muted-foreground"
                        />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-caption text-muted-foreground">
              {friends.length > 0 ? t("noMatches") : t("noFriends")}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
