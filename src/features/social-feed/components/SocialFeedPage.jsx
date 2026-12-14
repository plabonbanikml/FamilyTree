"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowRight,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/shared/EmptyState";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { PostComposer } from "@/features/social-feed/components/PostComposer";
import { PostCard } from "@/features/social-feed/components/PostCard";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";
import { computeTrustProfile } from "@/features/social-feed/data/verifiedCircle";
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

export function SocialFeedPage() {
  const t = useTranslations("SocialFeed");
  const { posts, setPosts } = useSocialFeed();

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [trustState, setTrustState] = useState({
    profileComplete: false,
    kycVerified: false,
    vaultActive: false,
  });
  const [dbMode, setDbMode] = useState(false);
  const [dbUser, setDbUser] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/social-feed")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.posts)) return;
        const mapped = data.posts.map((p) => ({
          id: p.id,
          kind: p.sharedToProfile ? "share" : "post",
          scope: p.visibility === "verifiedCircle" ? "verifiedCircle" : "family",
          author: {
            id: p.authorId,
            name: p.authorName,
            initials: p.authorInitials,
            badge: p.authorBadge !== "none" ? p.authorBadge : undefined,
          },
          content: p.content,
          image: p.imageUrl ? { src: p.imageUrl, name: "post-image" } : null,
          images: p.imageUrl ? [{ src: p.imageUrl, name: "post-image" }] : [],
          createdAt: p.createdAt,
          updatedAt: null,
          comments: (p.comments || []).map((c) => ({
            id: c.id,
            author: { id: c.authorId, name: c.authorName, initials: c.authorName.slice(0, 2).toUpperCase() },
            content: c.text,
            createdAt: c.createdAt,
            updatedAt: null,
          })),
        }));
        setPosts(mapped);
        setDbMode(true);
        if (data.currentUserId) {
          setDbUser({ id: data.currentUserId });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [setPosts]);

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { credentials: "same-origin", cache: "no-store" })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => { if (active && data?.id) setDbUser({ id: data.id, name: data.displayName || "", initials: (data.displayName || "").trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() }); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const trust = useMemo(() => computeTrustProfile(trustState), [trustState]);

  const author = {
    id: dbUser?.id || "",
    name: dbUser?.name || "",
    initials: dbUser?.initials || "",
    badge: trust.tier,
  };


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
    if (!dbMode || !author.id) return;
    const post = createPost({
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      author,
      content,
      images,
      createdAt: new Date().toISOString(),
    });
    if (post) {
        fetch("/api/social-feed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: post.content,
            imageUrl: post.images?.[0]?.src || null,
            visibility: scope,
          }),
        })
          .then((res) => res.ok ? res.json() : Promise.reject(new Error("postSaveFailed")))
          .then((data) => {
            const saved = data.post;
            setPosts((current) => [{ ...post, id: saved.id, author: { id: saved.authorId, name: saved.authorName, initials: saved.authorInitials, badge: saved.authorBadge }, createdAt: saved.createdAt, scope: saved.visibility, comments: [] }, ...current]);
            toast.success(t("postPublished"));
          })
          .catch(() => toast.error(t("errors.unavailable")));
    }
  }

  function share(original, caption) {
    if (!dbMode || !author.id || !original?.id) return;
    const post = createProfileShare({
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      original,
      author,
      caption,
      createdAt: new Date().toISOString(),
    });
    if (post) {
      fetch(`/api/social-feed/${encodeURIComponent(original.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "shareToProfile", note: caption || original.content || "" }),
        }).then((res) => { if (!res.ok) throw new Error(); setPosts((current) => [post, ...current]); toast.success(t("postShared")); })
          .catch(() => toast.error(t("errors.unavailable")));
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
                  onEdit={(postId, content) => {
                    if (dbMode) {
                      fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "edit", content }),
                      }).then((response) => { if (!response.ok) throw new Error(); setPosts((current) => editPost(current, postId, author.id, content, new Date().toISOString())); }).catch(() => toast.error(t("errors.unavailable")));
                    }
                  }}
                  onDelete={(postId) => {
                    if (dbMode) {
                      fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
                        method: "DELETE",
                      }).then((response) => { if (!response.ok) throw new Error(); setPosts((current) => deletePost(current, postId, author.id)); }).catch(() => toast.error(t("errors.unavailable")));
                    }
                  }}
                  onCommentAdd={(postId, content) => {
                    if (dbMode) {
                      fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "addComment", text: content }),
                      }).then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then((data) => setPosts((current) => addComment(current, postId, { id: data.comment?.id || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`, author, content, createdAt: data.comment?.createdAt || new Date().toISOString(), updatedAt: null }))).catch(() => toast.error(t("errors.unavailable")));
                    }
                  }}
                  onCommentEdit={(postId, commentId, content) => {
                    if (dbMode) {
                      fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "editComment", commentId, text: content }),
                      }).then((response) => { if (!response.ok) throw new Error(); setPosts((current) => editComment(current, postId, commentId, author.id, content, new Date().toISOString())); }).catch(() => toast.error(t("errors.unavailable")));
                    }
                  }}
                  onCommentDelete={(postId, commentId) => {
                    if (dbMode) {
                      fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "deleteComment", commentId }),
                      }).then((response) => { if (!response.ok) throw new Error(); setPosts((current) => deleteComment(current, postId, commentId, author.id)); }).catch(() => toast.error(t("errors.unavailable")));
                    }
                  }}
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

            <p className="rounded-xl border border-dashed border-border p-5 text-center text-caption text-muted-foreground">{t("emptyTitle")}</p>

          </section>
        </aside>
      </div>
    </main>
  );
}
