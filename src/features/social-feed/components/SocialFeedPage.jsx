"use client";

import { useTranslations } from "next-intl";
import { BadgeCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { PostComposer } from "@/features/social-feed/components/PostComposer";
import { PostCard } from "@/features/social-feed/components/PostCard";
import { addComment, createPost, createProfileShare, deleteComment, deletePost, editComment, editPost, getShareCount, sortPosts } from "@/features/social-feed/utils/feed";

function nextId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function SocialFeedPage() {
  const t = useTranslations("SocialFeed");
  const { user } = useDemoUser();
  const { posts, setPosts } = useSocialFeed();
  const author = { id: user.id, name: `${user.firstName} ${user.lastName}`, initials: `${user.firstName[0]}${user.lastName[0]}` };
  const orderedPosts = sortPosts(posts);

  function publish(content, images) {
    const post = createPost({ id: nextId("post"), author, content, images, createdAt: new Date().toISOString() });
    if (post) setPosts((current) => [post, ...current]);
  }

  function share(original, caption) {
    const post = createProfileShare({ id: nextId("share"), original, author, caption, createdAt: new Date().toISOString() });
    if (post) setPosts((current) => [post, ...current]);
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-[46rem] space-y-5 pb-6">
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
      <div className="flex justify-end"><span className="inline-flex items-center gap-1.5 rounded-full border bg-muted px-2.5 py-1 text-timestamp text-muted-foreground" title={t("draftNotice")}><BadgeCheck aria-hidden="true" className="size-3.5" />{t("previewBadge")}</span></div>
      <PostComposer author={author} onPublish={publish} />
      <section aria-label={t("feedLabel")} className="space-y-4">
        <h2 className="text-card-heading font-semibold">{t("recentPosts")}</h2>
        {orderedPosts.length === 0 ? <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} /> : orderedPosts.map((post) => (
          <PostCard key={post.id} post={post} currentUser={author} shareCount={getShareCount(posts, post.id)}
            onEdit={(postId, content) => setPosts((current) => editPost(current, postId, author.id, content, new Date().toISOString()))}
            onDelete={(postId) => setPosts((current) => deletePost(current, postId, author.id))}
            onCommentAdd={(postId, content) => setPosts((current) => addComment(current, postId, { id: nextId("comment"), author, content, createdAt: new Date().toISOString(), updatedAt: null }))}
            onCommentEdit={(postId, commentId, content) => setPosts((current) => editComment(current, postId, commentId, author.id, content, new Date().toISOString()))}
            onCommentDelete={(postId, commentId) => setPosts((current) => deleteComment(current, postId, commentId, author.id))}
            onShare={share} />
        ))}
      </section>
    </main>
  );
}
