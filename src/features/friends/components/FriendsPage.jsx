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
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import {
  VERIFIED_SUGGESTIONS,
  computeTrustProfile,
} from "@/features/social-feed/data/verifiedCircle";

const INITIAL_INCOMING_REQUESTS = [
  {
    id: "req-1",
    name: "Nadia Chowdhury",
    avatar: "/images/family/sufia_hayder_gen3.jpg",
    badge: "golden",
    points: 100,
    familyLabel: "Chowdhury Family",
    mutualNoteKey: "incomingNote",
  },
];

const INITIAL_FRIENDS = [
  {
    id: "fr-1",
    name: "Tariq Mahmud",
    avatar: "/images/family/Abul_hossain_1stgen.jpg",
    badge: "golden",
    points: 100,
    familyLabel: "Mahmud Family",
  },
  {
    id: "fr-2",
    name: "Sadia Karim",
    avatar: "/images/family/Mamtaz_shahid_gen3.jpg",
    badge: "blue",
    points: 70,
    familyLabel: "Karim Family",
  },
];

export function FriendsPage() {
  const t = useTranslations("Friends");
  const sf = useTranslations("SocialFeed");
  const nav = useTranslations("AppNav");

  const [tab, setTab] = useState("suggestions");
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("all");
  const [trustState, setTrustState] = useState({
    profileComplete: true,
    kycVerified: true,
    vaultActive: false,
  });

  const [friends, setFriends] = useState(INITIAL_FRIENDS);
  const [incoming, setIncoming] = useState(INITIAL_INCOMING_REQUESTS);
  const [connectedIds, setConnectedIds] = useState([]);

  const trust = useMemo(() => computeTrustProfile(trustState), [trustState]);

  const suggestionPool = useMemo(() => {
    const base = VERIFIED_SUGGESTIONS.map((p) => ({ ...p, via: null }));
    const mutual = [];
    for (const p of VERIFIED_SUGGESTIONS) {
      if (connectedIds.includes(p.id)) {
        for (const fam of p.verifiedFamilyMembers || []) {
          mutual.push(fam);
        }
      }
    }
    const all = [...base, ...mutual];
    const q = query.trim().toLowerCase();
    return all.filter((person) => {
      if (badgeFilter !== "all" && person.badge !== badgeFilter) return false;
      if (!q) return true;
      return `${person.name} ${person.familyLabel}`.toLowerCase().includes(q);
    });
  }, [connectedIds, badgeFilter, query]);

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
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-caption font-semibold text-brand-accent-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1 text-page font-bold">{t("title")}</h1>
          <p className="mt-1.5 max-w-2xl text-body text-muted-foreground">
            {t("description")}
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="rounded-xl">
          <Link href="/social-feed">{nav("socialFeed")}</Link>
        </Button>
      </header>

      {/* Strict Social-Feed-Only Privacy Boundary Banner */}
      <p className="rounded-2xl border border-primary/20 bg-primary-soft/50 px-4 py-3 text-caption text-foreground">
        <ShieldCheck
          aria-hidden="true"
          className="mr-2 inline size-4 text-primary"
        />
        {t("boundaryNotice")}
      </p>

      {/* Your Verification & Trust Points Strip */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-card-heading font-semibold">
              {sf("trust.yourStatusTitle")}
              {trust.tier !== "unverified" ? (
                <VerifiedBadge tier={trust.tier} showLabel />
              ) : (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-timestamp font-medium text-muted-foreground">
                  {sf("trust.unverifiedBadge")}
                </span>
              )}
            </h2>
            <p className="mt-1 text-caption text-muted-foreground">
              {trust.discoverableInFeed
                ? sf("trust.eligibleNote")
                : sf("trust.notEligibleNote")}
            </p>
          </div>
          <span className="text-nav font-bold text-primary">
            {trust.points} / 100 pts
          </span>
        </div>

        <Progress value={trust.points} className="mt-3 h-2" />

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {[
            { key: "profileComplete", labelKey: "trust.stepProfile", pts: "+25" },
            { key: "kycVerified", labelKey: "trust.stepKyc", pts: "+45" },
            { key: "vaultActive", labelKey: "trust.stepVault", pts: "+30" },
          ].map((step) => (
            <label
              key={step.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 text-caption"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={trustState[step.key]}
                  onChange={(e) =>
                    setTrustState((c) => ({ ...c, [step.key]: e.target.checked }))
                  }
                />
                <span className="font-medium text-foreground">
                  {sf(step.labelKey)}
                </span>
              </span>
              <span className="font-semibold text-primary">{step.pts}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Main 3 Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList className="w-max">
            <TabsTrigger value="suggestions">
              <Sparkles aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.suggestions")}
            </TabsTrigger>
            <TabsTrigger value="requests">
              <UserPlus aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.requests", { count: incoming.length })}
            </TabsTrigger>
            <TabsTrigger value="myFriends">
              <Users aria-hidden="true" className="mr-1.5 size-4" />
              {t("tabs.myFriends", { count: friends.length })}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: VERIFIED SUGGESTIONS */}
        <TabsContent value="suggestions" className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {["all", "golden", "blue"].map((key) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={badgeFilter === key ? "default" : "outline"}
                  className="h-8 rounded-full px-3.5 text-caption"
                  onClick={() => setBadgeFilter(key)}
                >
                  {t(`filters.${key}`)}
                </Button>
              ))}
            </div>

            <label className="relative sm:w-64">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-2.5 size-4 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className="h-9 rounded-full bg-surface pl-9 text-caption"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suggestionPool.map((person) => {
              const connected = connectedIds.includes(person.id);
              return (
                <article
                  key={person.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border">
                      <Image
                        src={person.avatar}
                        alt={person.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-nav font-semibold">
                          {person.name}
                        </h3>
                        <VerifiedBadge tier={person.badge} />
                      </div>
                      <p className="mt-0.5 text-caption text-muted-foreground">
                        {person.familyLabel}
                      </p>
                      <p className="mt-1 text-timestamp font-medium text-primary">
                        {person.via
                          ? sf("trust.viaVerifiedFamily", { name: person.via })
                          : `${person.points} pts · ${
                              person.badge === "golden"
                                ? sf("trust.goldenBadge")
                                : sf("trust.blueBadge")
                            }`}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={connected ? "secondary" : "default"}
                    disabled={connected}
                    onClick={() => handleConnect(person)}
                    className={`mt-4 w-full rounded-xl ${
                      connected ? "bg-success-soft text-success" : ""
                    }`}
                  >
                    {connected ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      <UserPlus aria-hidden="true" className="size-4" />
                    )}
                    {connected
                      ? sf("trust.connectedInFeed")
                      : sf("trust.connectFeedOnly")}
                  </Button>
                </article>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: INCOMING REQUESTS */}
        <TabsContent value="requests" className="mt-5">
          {incoming.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {incoming.map((req) => (
                <article
                  key={req.id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border">
                      <Image
                        src={req.avatar}
                        alt={req.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-nav font-semibold">
                          {req.name}
                        </h3>
                        <VerifiedBadge tier={req.badge} />
                      </div>
                      <p className="text-caption text-muted-foreground">
                        {req.familyLabel}
                      </p>
                      <p className="mt-1 text-timestamp text-muted-foreground">
                        {t(req.mutualNoteKey)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1 rounded-xl"
                      onClick={() => handleAcceptRequest(req)}
                    >
                      <UserCheck aria-hidden="true" className="size-4" />
                      {t("accept")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-xl"
                      onClick={() => handleDeclineRequest(req.id)}
                    >
                      <X aria-hidden="true" className="size-4" />
                      {t("decline")}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-caption text-muted-foreground">
              {t("noRequests")}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: MY VERIFIED FRIENDS */}
        <TabsContent value="myFriends" className="mt-5">
          {friends.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {friends.map((friend) => (
                <article
                  key={friend.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border">
                      <Image
                        src={friend.avatar}
                        alt={friend.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-nav font-semibold">
                          {friend.name}
                        </h3>
                        <VerifiedBadge tier={friend.badge} />
                      </div>
                      <p className="text-caption text-muted-foreground">
                        {friend.familyLabel} · {t("feedOnlyTag")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-xl"
                    >
                      <Link href="/messages">
                        <MessagesSquare aria-hidden="true" className="size-3.5" />
                        {nav("messages")}
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveFriend(friend.id)}
                      aria-label={t("removeFriend", { name: friend.name })}
                    >
                      <UserMinus aria-hidden="true" className="size-4 text-muted-foreground" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-caption text-muted-foreground">
              {t("noFriends")}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}
