"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowRight,
  BookHeart,
  CalendarDays,
  Check,
  CheckCircle2,
  Heart,
  ImagePlus,
  MessageCircle,
  QrCode,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import {
  DASHBOARD_EVENTS,
  DASHBOARD_SCHEDULE,
} from "@/mocks/application";
import { FamilyStoriesStrip } from "@/features/dashboard/components/FamilyStoriesStrip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const makeId = (prefix) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 9)}`;

const FAMILY_CONTACTS = [
  { id: "c1", name: "Amina Rahman", roleKey: "contacts.sister", avatar: "/images/family/Aysha_foyez_gen2.jpg", online: true },
  { id: "c2", name: "Tariq Rahman", roleKey: "contacts.father", avatar: "/images/family/Humayun_ahmed_gen3.jpg", online: true },
  { id: "c3", name: "Mariam Begum", roleKey: "contacts.grandmother", avatar: "/images/family/Fatemabegum_1stgen.jpg", online: false },
  { id: "c4", name: "Nuhash", roleKey: "contacts.cousin", avatar: "/images/family/Nuhash_humayun_gen4.png", online: true },
  { id: "c5", name: "Jalal Uddin", roleKey: "contacts.uncle", avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg", online: false },
];

const POST_AVATARS = {
  "member-amina": "/images/family/Aysha_foyez_gen2.jpg",
  "member-mariam": "/images/family/Fatemabegum_1stgen.jpg",
};

const POST_REAL_PHOTOS = {
  "post-2": "/images/editorial/vintage-sofa.jpg",
  "post-1": "/images/editorial/multigen-garden.avif",
};

export function DashboardPage() {
  const t = useTranslations("Dashboard");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const { user } = useDemoUser();
  const { notifications } = useNotifications();
  const { posts, setPosts } = useSocialFeed();

  const fileInputRef = useRef(null);
  const blobUrlsRef = useRef([]);

  const [composerOpen, setComposerOpen] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [draftPhoto, setDraftPhoto] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [likedIds, setLikedIds] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [requestStatus, setRequestStatus] = useState("pending");
  const [completedCare, setCompletedCare] = useState({});

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  const firstName = user?.firstName || "Demo";
  const fullName = `${firstName} ${user?.lastName || "User"}`;
  const userInitials = fullName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const activeEmergency = notifications.find(
    (item) => item.id === "emergency" && item.needsAction
  );

  function handlePickPhoto(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.push(url);
    setDraftPhoto({ src: url, name: file.name });
    setComposerOpen(true);
    event.target.value = "";
  }

  function handlePublishPost(event) {
    event.preventDefault();
    if (!draftText.trim() && !draftPhoto) return;
    const newPost = {
      id: makeId("home-post"),
      kind: "post",
      scope: "family",
      language: "en",
      author: { id: "demo-user-001", name: fullName, initials: userInitials },
      createdAt: new Date().toISOString(),
      updatedAt: null,
      content: draftText.trim() || t("composer.sharedPhotoFallback"),
      image: draftPhoto,
      images: draftPhoto ? [draftPhoto] : [],
      comments: [],
    };
    setPosts((all) => [newPost, ...all]);
    setDraftText("");
    setDraftPhoto(null);
    setComposerOpen(false);
  }

  function handleQuickCheckIn() {
    setCheckedIn(true);
    const checkInPost = {
      id: makeId("checkin"),
      kind: "post",
      scope: "family",
      language: "en",
      author: { id: "demo-user-001", name: fullName, initials: userInitials },
      createdAt: new Date().toISOString(),
      updatedAt: null,
      content: t("checkIn.postContent"),
      image: null,
      images: [],
      comments: [],
    };
    setPosts((all) => [checkInPost, ...all]);
  }

  function handleAddComment(postId, event) {
    event.preventDefault();
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    const comment = {
      id: makeId("c"),
      author: { id: "demo-user-001", name: fullName, initials: userInitials },
      content: text,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    };
    setPosts((all) =>
      all.map((p) =>
        p.id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p
      )
    );
    setCommentDrafts((current) => ({ ...current, [postId]: "" }));
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid max-w-[1100px] items-start gap-6 pb-10 lg:grid-cols-[minmax(0,1fr)_19rem] xl:gap-8 xl:grid-cols-[minmax(0,660px)_20rem]"
    >
      {/* CENTER STAGE: Composer -> Family Stories -> Live Family Feed */}
      <div className="min-w-0 space-y-4">
        {/* Conditional Active Emergency Strip (only if urgent) */}
        {activeEmergency && (
          <Link
            href="/emergency"
            className="flex items-center justify-between gap-3 rounded-2xl border border-emergency/30 bg-emergency-soft/80 px-4 py-3 text-caption transition-colors hover:bg-emergency-soft"
          >
            <span className="flex items-center gap-2 font-medium text-emergency">
              <ShieldAlert aria-hidden="true" className="size-4 shrink-0" />
              {t("pulse.emergency")}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emergency">
              {t("pulse.openEmergency")}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </span>
          </Link>
        )}

        {/* 1. Quick Family Composer (Facebook-style clean white card) */}
        <section className="rounded-2xl bg-surface p-4 shadow-[0_1px_3px_rgba(38,33,42,0.08)]">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 shrink-0">
              <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="flex min-h-10 flex-1 items-center rounded-full bg-secondary-surface px-4 text-left text-body text-muted-foreground transition-colors hover:bg-hover"
            >
              {t("composer.placeholder", { name: firstName })}
            </button>
          </div>

          {composerOpen && (
            <form onSubmit={handlePublishPost} className="mt-3 space-y-3 border-t pt-3">
              <Textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={t("composer.placeholder", { name: firstName })}
                className="min-h-20 resize-none border-0 bg-secondary-surface/60 focus-visible:ring-1"
                autoFocus
              />
              {draftPhoto && (
                <div className="relative h-48 w-full overflow-hidden rounded-xl border">
                  <Image
                    src={draftPhoto.src}
                    alt={draftPhoto.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setComposerOpen(false);
                    setDraftPhoto(null);
                  }}
                >
                  {t("composer.cancel")}
                </Button>
                <Button type="submit" size="sm">
                  {t("composer.post")}
                </Button>
              </div>
            </form>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handlePickPhoto}
          />

          <div className="mt-3 grid grid-cols-3 gap-1 border-t border-border/70 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl px-2 text-caption font-medium text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-foreground"
            >
              <ImagePlus aria-hidden="true" className="size-4 text-success" />
              <span className="truncate">{t("composer.photo")}</span>
            </button>

            <button
              type="button"
              disabled={checkedIn}
              onClick={handleQuickCheckIn}
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl px-2 text-caption font-medium text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-foreground disabled:text-success"
            >
              {checkedIn ? (
                <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
              ) : (
                <Heart aria-hidden="true" className="size-4 text-emergency" />
              )}
              <span className="truncate">
                {checkedIn ? t("composer.checkedIn") : t("composer.checkIn")}
              </span>
            </button>

            <Link
              href="/memorial"
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl px-2 text-caption font-medium text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-foreground"
            >
              <BookHeart
                aria-hidden="true"
                className="size-4 text-brand-accent-foreground"
              />
              <span className="truncate">{t("composer.memory")}</span>
            </Link>
          </div>
        </section>

        {/* 2. Visual Family Moments / Stories Strip */}
        <FamilyStoriesStrip onCreateClick={() => setComposerOpen(true)} />

        {/* 3. Live Family Feed Posts */}
        <div className="space-y-4">
          {posts.map((post) => {
            const avatarSrc = POST_AVATARS[post.author?.id];
            const photoSrc = POST_REAL_PHOTOS[post.id] || post.image?.src;
            const liked = Boolean(likedIds[post.id]);
            const likeCount = (post.id === "post-2" ? 7 : 4) + (liked ? 1 : 0);

            return (
              <article
                key={post.id}
                className="overflow-hidden rounded-2xl bg-surface shadow-[0_1px_3px_rgba(38,33,42,0.08)]"
              >
                {/* Post Header */}
                <div className="flex items-center gap-3 px-4 pt-4">
                  {avatarSrc ? (
                    <div className="relative size-10 shrink-0 overflow-hidden rounded-full">
                      <Image
                        src={avatarSrc}
                        alt={post.author?.name || ""}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <Avatar className="size-10 shrink-0">
                      <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">
                        {post.author?.initials || "FM"}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-nav font-semibold text-foreground">
                      {post.author?.name}
                    </p>
                    <p className="text-timestamp text-muted-foreground">
                      {format.dateTime(new Date(post.createdAt), {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}{" "}
                      · {t("feed.familyOnly")}
                    </p>
                  </div>
                </div>

                {/* Post Body */}
                <p className="px-4 py-3 text-body text-foreground">
                  {post.content}
                </p>

                {/* Post Photo */}
                {photoSrc && (
                  <div className="relative aspect-[16/10] w-full bg-muted">
                    <Image
                      src={photoSrc}
                      alt={post.image?.name || post.author?.name || ""}
                      fill
                      unoptimized={
                        photoSrc.startsWith("data:") ||
                        photoSrc.startsWith("blob:")
                      }
                      sizes="(max-width: 768px) 100vw, 660px"
                      className="object-cover"
                    />
                  </div>
                )}

                {/* Counts + Action Bar */}
                <div className="px-4 pb-3 pt-2.5">
                  <div className="flex items-center justify-between border-b border-border/70 pb-2 text-timestamp text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex size-4 items-center justify-center rounded-full bg-primary text-white">
                        <Heart aria-hidden="true" className="size-2.5 fill-current" />
                      </span>
                      {likeCount}
                    </span>
                    <span>
                      {t("feed.commentCount", {
                        count: post.comments?.length || 0,
                      })}
                    </span>
                  </div>

                  <div className="mt-1 grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setLikedIds((all) => ({ ...all, [post.id]: !all[post.id] }))
                      }
                      className={`flex min-h-9 items-center justify-center gap-2 rounded-lg text-caption font-medium transition-colors hover:bg-secondary-surface ${
                        liked ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      <Heart
                        aria-hidden="true"
                        className={`size-4 ${liked ? "fill-primary text-primary" : ""}`}
                      />
                      {t("feed.love")}
                    </button>

                    <Link
                      href="/social-feed"
                      className="flex min-h-9 items-center justify-center gap-2 rounded-lg text-caption font-medium text-muted-foreground transition-colors hover:bg-secondary-surface hover:text-foreground"
                    >
                      <MessageCircle aria-hidden="true" className="size-4" />
                      {t("feed.comment")}
                    </Link>
                  </div>

                  {/* Existing Comments */}
                  {post.comments?.length > 0 && (
                    <div className="mt-2.5 space-y-2 border-t border-border/60 pt-2.5">
                      {post.comments.slice(-2).map((comment) => (
                        <div
                          key={comment.id}
                          className="rounded-xl bg-secondary-surface/80 px-3 py-2"
                        >
                          <p className="text-timestamp font-semibold text-foreground">
                            {comment.author?.name}
                          </p>
                          <p className="text-caption text-foreground/90">
                            {comment.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Quick Comment */}
                  <form
                    onSubmit={(e) => handleAddComment(post.id, e)}
                    className="mt-2.5 flex items-center gap-2"
                  >
                    <Input
                      value={commentDrafts[post.id] || ""}
                      onChange={(e) =>
                        setCommentDrafts((current) => ({
                          ...current,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder={t("feed.writeComment")}
                      className="h-9 rounded-full border-0 bg-secondary-surface px-3.5 text-caption"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0 rounded-full text-primary"
                      aria-label={t("feed.sendComment")}
                    >
                      <Send aria-hidden="true" className="size-4" />
                    </Button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* QUIET RIGHT RAIL: Open & Borderless (Facebook-style!) */}
      <aside className="space-y-5 lg:sticky lg:top-20">
        {/* 1. Family Connection Request (Confirm / Later) */}
        <section className="space-y-3 border-b border-border/75 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-caption font-semibold text-muted-foreground">
              {t("rightRail.requestsTitle")}
            </h2>
            <Link
              href="/notifications"
              className="text-timestamp font-medium text-primary hover:underline"
            >
              {t("seeAll")}
            </Link>
          </div>

          {requestStatus === "pending" ? (
            <div className="flex items-start gap-3">
              <div className="relative size-11 shrink-0 overflow-hidden rounded-full">
                <Image
                  src="/images/family/Ahsan_Habib_gen3.jpg"
                  alt="Rafiq Hasan"
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-nav font-semibold text-foreground">
                  Rafiq Hasan
                </p>
                <p className="text-timestamp text-muted-foreground">
                  {t("rightRail.requestMeta")}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 flex-1 rounded-lg text-timestamp"
                    onClick={() => setRequestStatus("confirmed")}
                  >
                    {t("rightRail.confirm")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-8 flex-1 rounded-lg text-timestamp"
                    onClick={() => setRequestStatus("dismissed")}
                  >
                    {t("rightRail.later")}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-success-soft/70 px-3 py-2 text-timestamp font-medium text-success">
              {requestStatus === "confirmed"
                ? t("rightRail.requestConfirmed")
                : t("rightRail.requestDismissed")}
            </p>
          )}
        </section>

        {/* 2. Birthdays, Events & Remembrance */}
        <section className="space-y-2.5 border-b border-border/75 pb-4">
          <h2 className="text-caption font-semibold text-muted-foreground">
            {t("rightRail.specialDaysTitle")}
          </h2>

          {DASHBOARD_EVENTS.slice(0, 1).map((item) => (
            <Link
              key={item.key}
              href="/events"
              className="flex items-start gap-2.5 rounded-xl p-2 transition-colors hover:bg-hover/60"
            >
              <CalendarDays
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <div className="min-w-0">
                <p className="text-caption font-medium text-foreground">
                  {t(`eventItems.${item.key}`)}
                </p>
                <p className="text-timestamp text-muted-foreground">
                  {t(`eventItems.${item.when}`)}
                </p>
              </div>
            </Link>
          ))}

          <Link
            href="/memorial"
            className="flex items-start gap-2.5 rounded-xl bg-brand-accent-soft/60 p-2.5 transition-colors hover:bg-brand-accent-soft"
          >
            <BookHeart
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-brand-accent-foreground"
            />
            <div className="min-w-0">
              <p className="text-caption font-medium text-foreground">
                {t("remembrance.title")}
              </p>
              <p className="text-timestamp text-muted-foreground">
                {t("remembrance.subtitle")}
              </p>
            </div>
          </Link>
        </section>

        {/* 3. Today's Care (Compact Inline Done) */}
        <section className="space-y-2 border-b border-border/75 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-caption font-semibold text-muted-foreground">
              {t("schedule")}
            </h2>
            <Link
              href="/family-care"
              className="text-timestamp font-medium text-primary hover:underline"
            >
              {nav("familyCare")}
            </Link>
          </div>
          {DASHBOARD_SCHEDULE.map((item) => {
            const done = Boolean(completedCare[item.key]);
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 rounded-xl p-1.5"
              >
                <div className="min-w-0">
                  <p
                    className={`truncate text-caption font-medium ${
                      done ? "text-muted-foreground line-through" : "text-foreground"
                    }`}
                  >
                    {t(`scheduleItems.${item.key}`)}
                  </p>
                  <p className="text-timestamp text-muted-foreground">
                    {format.dateTime(new Date(item.time), "time")}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={done ? "secondary" : "outline"}
                  onClick={() =>
                    setCompletedCare((c) => ({ ...c, [item.key]: !c[item.key] }))
                  }
                  className={`h-7 shrink-0 rounded-lg px-2.5 text-timestamp ${
                    done ? "bg-success-soft text-success" : ""
                  }`}
                >
                  <Check aria-hidden="true" className="size-3" />
                  {done ? t("doneLabel") : t("markDone")}
                </Button>
              </div>
            );
          })}
        </section>

        {/* 4. Family Circle (Contacts — like Facebook Right Rail) */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-caption font-semibold text-muted-foreground">
              {t("rightRail.contactsTitle")}
            </h2>
            <Link
              href="/family-tree"
              className="inline-flex items-center gap-1 text-timestamp font-medium text-primary hover:underline"
            >
              <Users aria-hidden="true" className="size-3.5" />
              {nav("familyTree")}
            </Link>
          </div>

          {FAMILY_CONTACTS.map((person) => (
            <Link
              key={person.id}
              href="/messages"
              className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-hover/60"
            >
              <div className="relative size-9 shrink-0">
                <div className="relative size-9 overflow-hidden rounded-full">
                  <Image
                    src={person.avatar}
                    alt={person.name}
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                </div>
                {person.online && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-success"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-caption font-medium text-foreground">
                  {person.name}
                </p>
                <p className="text-timestamp text-muted-foreground">
                  {t(person.roleKey)}
                </p>
              </div>
            </Link>
          ))}

          {/* Quiet Emergency QR Link */}
          <Link
            href="/emergency-bridge"
            className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-border/75 bg-surface px-3 py-2.5 text-timestamp font-medium text-foreground transition-colors hover:border-primary/40"
          >
            <span className="flex items-center gap-2">
              <QrCode aria-hidden="true" className="size-4 text-primary" />
              {nav("emergencyBridge")}
            </span>
            <Sparkles aria-hidden="true" className="size-3.5 text-brand-accent" />
          </Link>
        </section>
      </aside>
    </main>
  );
}
