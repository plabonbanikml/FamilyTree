"use client";

import { useTranslations } from "next-intl";
import { Newspaper } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { PostCard } from "@/features/social-feed/client";
import { useProfileWorkspace } from "@/features/profile/hooks/useProfileWorkspace";
import { ProfileHero } from "@/features/profile/components/ProfileHero";
import { ProfileAboutCard } from "@/features/profile/components/ProfileAboutCard";
import { ProfileSidebar } from "@/features/profile/components/ProfileSidebar";
import { EditProfileDialog } from "@/features/profile/components/EditProfileDialog";

export function ProfilePage({ initialMember = null }) {
  const t = useTranslations("Profile");
  const ws = useProfileWorkspace(initialMember);

  if ((ws.loading && !ws.myProfile) || (ws.memberLoading && !ws.viewedMember)) {
    return (
      <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
        <div className="h-56 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </main>
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
      <ProfileHero
        isSelf={ws.isSelf}
        fullName={ws.fullName}
        activeProfile={ws.activeProfile}
        myProfile={ws.myProfile}
        avatarSrc={ws.avatarSrc}
        coverSrc={ws.coverSrc}
        onUploadImage={ws.uploadImage}
        onEditClick={ws.openEditDialog}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <ProfileAboutCard
            isSelf={ws.isSelf}
            viewedMember={ws.viewedMember}
            activeProfile={ws.activeProfile}
            myProfile={ws.myProfile}
          />

          {ws.isSelf && (
            <section className="space-y-4">
              <h2 className="text-section font-semibold text-foreground">
                {t("posts")}
              </h2>
              {ws.ownPosts.length ? (
                ws.ownPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUser={{ id: ws.sessionUserId, name: ws.fullName }}
                    onToggleLike={(postId) =>
                      ws.patchPost(postId, { action: "toggleLike" })
                    }
                    onEdit={(postId, content) =>
                      ws.patchPost(postId, { action: "edit", content })
                    }
                    onDelete={ws.deleteFeedPost}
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
                      ws.patchPost(original.id, {
                        action: "shareToProfile",
                        note: caption,
                      })
                    }
                  />
                ))
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-card p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Newspaper aria-hidden="true" className="size-5" />
                    </span>
                    <p className="text-xs text-muted-foreground">{t("noPosts")}</p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="rounded-xl text-xs">
                    <Link href="/social-feed">{t("browseFeed")}</Link>
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>

        <ProfileSidebar
          connections={ws.connections}
          viewedMember={ws.viewedMember}
          isSelf={ws.isSelf}
          upcomingEvent={ws.upcomingEvent}
          onSelectConnection={ws.selectConnection}
          onResetToSelf={ws.resetToSelf}
        />
      </div>

      <EditProfileDialog
        open={ws.editing}
        onOpenChange={ws.setEditing}
        draft={ws.draft}
        onDraftChange={ws.setDraft}
        saving={ws.saving}
        onSubmit={ws.saveProfile}
      />
    </main>
  );
}
