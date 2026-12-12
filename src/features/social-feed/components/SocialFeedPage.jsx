"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { ActivePresenceBar } from "@/features/social-feed/components/ActivePresenceBar";
import { PostComposer } from "@/features/social-feed/components/PostComposer";
import { PostCard } from "@/features/social-feed/components/PostCard";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import {
  VERIFIED_SUGGESTIONS,
  computeTrustProfile,
} from "@/features/social-feed/data/verifiedCircle";
import {
  addComment,
  createPost,
  createProfileShare,
  deleteComment,
  deletePost,
  editComment,
  editPost,
  getShareCount,
  sortPosts,
} from "@/features/social-feed/utils/feed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

function nextId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}`}`;
}

export function SocialFeedPage() {
  const t = useTranslations("SocialFeed");
  const { user } = useDemoUser();
  const { posts, setPosts } = useSocialFeed();

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [trustState, setTrustState] = useState({
    profileComplete: true,
    kycVerified: true,
    vaultActive: false,
  });
  const [connectedIds, setConnectedIds] = useState([]);

  const trust = useMemo(() => computeTrustProfile(trustState), [trustState]);

  const author = {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`,
    initials: `${user.firstName[0]}${user.lastName[0]}`,
    badge: trust.tier,
  };

  // Mutual verified family discovery: once connected with a verified user,
  // their verified family members also become discoverable (strictly in Social Feed!).
  const visibleSuggestions = useMemo(() => {
    const base = VERIFIED_SUGGESTIONS.map((person) => ({
      ...person,
      via: null,
    }));
    const expanded = [];
    for (const person of VERIFIED_SUGGESTIONS) {
      if (connectedIds.includes(person.id)) {
        for (const fam of person.verifiedFamilyMembers || []) {
          expanded.push(fam);
        }
      }
    }
    return [...base, ...expanded];
  }, [connectedIds]);

  const orderedPosts = useMemo(() => {
    const sorted = sortPosts(posts);
    const q = query.trim().toLowerCase();
    return sorted.filter((post) => {
      if (filter === "family" && post.scope && !["family", "verifiedCircle"].includes(post.scope)) return false;
      if (filter === "verified" && post.scope !== "verifiedCircle") return false;
      if (filter === "photos" && !post.images?.length && !post.image) return false;
      if (!q) return true;
      return `${post.content || ""} ${post.author?.name || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [posts, filter, query]);

  function publish(content, images, scope = "family") {
    const post = createPost({
      id: nextId("post"),
      author,
      content,
      images,
      createdAt: new Date().toISOString(),
    });
    if (post) {
      setPosts((current) => [{ ...post, scope }, ...current]);
      toast.success(t("postPublished"));
    }
  }

  function share(original, caption) {
    const post = createProfileShare({
      id: nextId("share"),
      original,
      author,
      caption,
      createdAt: new Date().toISOString(),
    });
    if (post) {
      setPosts((current) => [post, ...current]);
      toast.success(t("postShared"));
    }
  }

  function toggleConnect(person) {
    const exists = connectedIds.includes(person.id);
    if (exists) {
      setConnectedIds((all) => all.filter((id) => id !== person.id));
    } else {
      setConnectedIds((all) => [...all, person.id]);
      toast.success(t("trust.connectedToast", { name: person.name }));
    }
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]">
        {/* MAIN FEED COLUMN */}
        <div className="min-w-0 space-y-4">
          {/* Search Bar above Active Now */}
          <label className="relative block">
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-3 size-4 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-10 w-full rounded-xl border-border bg-surface pl-10 text-caption shadow-xs"
            />
          </label>

          <ActivePresenceBar />

          <PostComposer
            author={author}
            userTier={trust.tier}
            onPublish={publish}
          />

          {/* Filter Pills: All · My Family · Friends */}
          <div className="flex flex-wrap gap-2">
            {["all", "family", "verified"].map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                aria-pressed={filter === key}
                variant={filter === key ? "default" : "outline"}
                className="h-8 rounded-full px-4 text-caption"
                onClick={() => setFilter(key)}
              >
                {t(`filters.${key}`)}
              </Button>
            ))}
          </div>

          <section aria-label={t("feedLabel")} className="space-y-4">
            {orderedPosts.length === 0 ? (
              <EmptyState
                title={t("emptyTitle")}
                description={t("emptyDescription")}
              />
            ) : (
              orderedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={author}
                  shareCount={getShareCount(posts, post.id)}
                  onEdit={(postId, content) =>
                    setPosts((current) =>
                      editPost(
                        current,
                        postId,
                        author.id,
                        content,
                        new Date().toISOString()
                      )
                    )
                  }
                  onDelete={(postId) =>
                    setPosts((current) => deletePost(current, postId, author.id))
                  }
                  onCommentAdd={(postId, content) =>
                    setPosts((current) =>
                      addComment(current, postId, {
                        id: nextId("comment"),
                        author,
                        content,
                        createdAt: new Date().toISOString(),
                        updatedAt: null,
                      })
                    )
                  }
                  onCommentEdit={(postId, commentId, content) =>
                    setPosts((current) =>
                      editComment(
                        current,
                        postId,
                        commentId,
                        author.id,
                        content,
                        new Date().toISOString()
                      )
                    )
                  }
                  onCommentDelete={(postId, commentId) =>
                    setPosts((current) =>
                      deleteComment(current, postId, commentId, author.id)
                    )
                  }
                  onShare={share}
                />
              ))
            )}
          </section>
        </div>

        {/* RIGHT RAIL: Trust Badge Status + Verified-Only Suggestions (Social Feed Only) */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          {/* 1. Your Verification & Trust Points Card */}
          <section className="space-y-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-caption font-semibold text-foreground">
                {t("trust.yourStatusTitle")}
              </h2>
              {trust.tier !== "unverified" ? (
                <VerifiedBadge tier={trust.tier} showLabel />
              ) : (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[0.7rem] font-medium text-muted-foreground">
                  {t("trust.unverifiedBadge")}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-timestamp text-muted-foreground">
                <span>{t("trust.pointsLabel", { points: trust.points })}</span>
                <span>100 pts</span>
              </div>
              <Progress value={trust.points} className="mt-1.5 h-2" />
            </div>

            <div className="space-y-2 border-t border-border/75 pt-3">
              {[
                { key: "profileComplete", labelKey: "trust.stepProfile", pts: "+25" },
                { key: "kycVerified", labelKey: "trust.stepKyc", pts: "+45" },
                { key: "vaultActive", labelKey: "trust.stepVault", pts: "+30" },
              ].map((step) => (
                <label
                  key={step.key}
                  className="flex cursor-pointer items-center justify-between gap-2 text-timestamp"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-3.5 accent-primary"
                      checked={trustState[step.key]}
                      onChange={(e) =>
                        setTrustState((current) => ({
                          ...current,
                          [step.key]: e.target.checked,
                        }))
                      }
                    />
                    <span className="text-foreground">{t(step.labelKey)}</span>
                  </span>
                  <span className="font-semibold text-primary">{step.pts}</span>
                </label>
              ))}
            </div>

            <p className="rounded-xl bg-secondary-surface/80 p-2.5 text-[0.72rem] leading-relaxed text-muted-foreground">
              {trust.discoverableInFeed
                ? t("trust.eligibleNote")
                : t("trust.notEligibleNote")}
            </p>
          </section>

          {/* 2. Verified-Only Suggestions (Strictly Social Feed Only!) */}
          <section className="space-y-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-caption font-semibold text-foreground">
                <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                {t("trust.suggestionsTitle")}
              </h2>
              <Link
                href="/friends"
                className="inline-flex items-center gap-1 text-timestamp font-semibold text-primary hover:underline"
              >
                {t("trust.openFriends")}
                <ArrowRight aria-hidden="true" className="size-3" />
              </Link>
            </div>
            <p className="text-[0.72rem] leading-relaxed text-muted-foreground">
              {t("trust.socialFeedOnlyNotice")}
            </p>

            <div className="relative h-[19.5rem] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]">
              <div className="verified-vertical-scroll flex flex-col gap-3 will-change-transform">
                {[...visibleSuggestions, ...visibleSuggestions].map((person, idx) => {
                  const connected = connectedIds.includes(person.id);
                  return (
                    <div
                      key={`${person.id}-${idx}`}
                      className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/60 p-2.5"
                    >
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={person.avatar}
                          alt={person.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <p className="truncate text-caption font-semibold text-foreground">
                            {person.name}
                          </p>
                          <VerifiedBadge tier={person.badge} />
                        </div>
                        <p className="truncate text-[0.7rem] text-muted-foreground">
                          {t("trust.mutualWith", {
                            name: person.mutualName,
                            count: person.mutualCount,
                          })}
                        </p>

                        <Button
                          type="button"
                          size="sm"
                          variant={connected ? "secondary" : "outline"}
                          onClick={() => toggleConnect(person)}
                          className={`mt-2 h-7 w-full rounded-lg text-[0.72rem] ${
                            connected
                              ? "bg-success-soft text-success hover:bg-success-soft"
                              : ""
                          }`}
                        >
                          {connected ? (
                            <Check aria-hidden="true" className="size-3" />
                          ) : (
                            <UserPlus aria-hidden="true" className="size-3" />
                          )}
                          {connected
                            ? t("trust.connectedInFeed")
                            : t("trust.connectFeedOnly")}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {connectedIds.length > 0 && (
              <p className="flex items-start gap-1.5 rounded-xl bg-primary-soft/60 p-2.5 text-[0.72rem] text-primary">
                <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                {t("trust.mutualDiscoveryActive")}
              </p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
