"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, RefreshCw, Search, TreeDeciduous } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/shared/EmptyState";
import { useSocialFeedWorkspace } from "@/features/social-feed/hooks/useSocialFeedWorkspace";
import { ActivePresenceBar } from "@/features/social-feed/components/ActivePresenceBar";
import { PostComposer } from "@/features/social-feed/components/PostComposer";
import { PostCard } from "@/features/social-feed/components/PostCard";
import { TrustStatusCard } from "@/features/social-feed/components/TrustStatusCard";
import { VerifiedSuggestionsCard } from "@/features/social-feed/components/VerifiedSuggestionsCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SocialFeedPage() {
  const t = useTranslations("SocialFeed");
  const ws = useSocialFeedWorkspace();

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]">
        {/* MAIN FEED COLUMN */}
        <div className="min-w-0 space-y-4">
          <label className="relative block">
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-3 size-4 text-muted-foreground"
            />
            <Input
              value={ws.query}
              onChange={(e) => ws.setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="h-10 w-full rounded-xl border-border bg-surface pl-10 text-caption shadow-xs"
            />
          </label>

          <ActivePresenceBar
            members={ws.familyPresenceMembers}
            loading={ws.spacesLoading}
            hasSpace={ws.hasSpace}
            myActive={ws.myActive}
            onToggleActive={() => ws.setMyActive((v) => !v)}
          />

          {ws.sessionUserId && !ws.spacesLoading && !ws.hasSpace && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-accent/40 bg-brand-accent-soft/60 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-foreground">
                  <TreeDeciduous aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-caption font-semibold text-foreground">
                    {t("noSpaceBannerTitle")}
                  </p>
                  <p className="mt-0.5 text-timestamp text-muted-foreground">
                    {t("noSpaceBannerDesc")}
                  </p>
                </div>
              </div>
              <Button asChild size="sm" className="shrink-0 rounded-xl">
                <Link href="/family-tree">{t("noSpaceBannerCta")}</Link>
              </Button>
            </div>
          )}

          <PostComposer
            author={ws.author}
            userTier={ws.trust.tier}
            onPublish={ws.publish}
            disabled={!ws.sessionUserId || (!ws.spacesLoading && !ws.hasSpace)}
          />

          <div className="flex flex-wrap gap-2">
            {["all", "family", "verified", "photos"].map((key) => (
              <Button
                key={key}
                type="button"
                size="sm"
                aria-pressed={ws.filter === key}
                variant={ws.filter === key ? "default" : "outline"}
                className="h-8 rounded-full px-4 text-caption"
                onClick={() => ws.setFilter(key)}
              >
                {t(`filters.${key}`)}
              </Button>
            ))}
          </div>

          {ws.error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
            >
              <span className="inline-flex items-center gap-2">
                <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
                {t("loadError")}
              </span>
              <Button type="button" size="sm" variant="outline" onClick={ws.refresh}>
                <RefreshCw aria-hidden="true" className="size-3.5" />
                {t("retry")}
              </Button>
            </div>
          )}

          <section aria-label={t("feedLabel")} className="space-y-4">
            {ws.loading && ws.posts.length === 0 ? (
              <div className="space-y-4">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-2xl border border-border bg-card"
                  />
                ))}
              </div>
            ) : ws.orderedPosts.length === 0 ? (
              <div className="space-y-3">
                <EmptyState
                  title={ws.emptyCopy.title}
                  description={ws.emptyCopy.description}
                />
                {ws.emptyCopy.canReset && (
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        ws.setFilter("all");
                        ws.setQuery("");
                      }}
                    >
                      {t("clearFilters")}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              ws.orderedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={ws.author}
                  shareCount={ws.shareCounts.get(post.id) || 0}
                  onToggleLike={(postId) =>
                    ws.patchPost(postId, { action: "toggleLike" })
                  }
                  onEdit={(postId, content) =>
                    ws.patchPost(postId, { action: "edit", content })
                  }
                  onDelete={(postId) => ws.removePost(postId)}
                  onCommentAdd={(postId, text) =>
                    ws.patchPost(postId, { action: "addComment", text })
                  }
                  onCommentEdit={(postId, commentId, text) =>
                    ws.patchPost(postId, {
                      action: "editComment",
                      commentId,
                      text,
                    })
                  }
                  onCommentDelete={(postId, commentId) =>
                    ws.patchPost(postId, { action: "deleteComment", commentId })
                  }
                  onShare={(original, caption) =>
                    ws.patchPost(
                      original.id,
                      { action: "shareToProfile", note: caption },
                      "postShared"
                    )
                  }
                />
              ))
            )}
          </section>
        </div>

        {/* RIGHT RAIL: Read-Only Real Trust Status + Real Friend Suggestions */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <TrustStatusCard trust={ws.trust} trustState={ws.trustState} />
          <VerifiedSuggestionsCard
            suggestions={ws.suggestions}
            pendingTargetIds={ws.pendingTargetIds}
            connectingId={ws.connectingId}
            onConnect={ws.handleConnectSuggestion}
          />
        </aside>
      </div>
    </main>
  );
}
