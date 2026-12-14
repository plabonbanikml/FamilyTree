"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { PostCard } from "@/features/social-feed/components/PostCard";
import {
  createProfileShare,
  addComment,
  editPost,
  deletePost,
  editComment,
  deleteComment,
  getShareCount,
  sortPosts,
} from "@/features/social-feed/utils/feed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  CalendarDays,
  Camera,
  Copy,
  MapPin,
  MessageCircle,
  Network,
  Newspaper,
  Pencil,
  QrCode,
  ShieldCheck,
  UserRound,
} from "lucide-react";

const EMPTY_PROFILE = {
  id: "",
  initials: "",
  bio: "",
  location: "",
  occupation: "",
  education: "",
  birthday: "",
  email: "",
  phone: "",
  cover: null,
  avatar: null,
  visibility: { contact: false, birthday: true },
};

const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export function ProfilePage({ initialMember }) {
  const t = useTranslations("Profile");
  const locale = useLocale();
  const { posts, setPosts } = useSocialFeed();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [dbMode, setDbMode] = useState(false);
  const [dbDisplayName, setDbDisplayName] = useState(null);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("self");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.id) return;
        const name = data.displayName || "Family Member";
        const mapped = {
          id: data.id,
          userId: data.id,
          initials: name
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase(),
          bio: data.bio || "",
          location: data.location || "",
          occupation: data.occupation || "",
          education: data.education || "",
          birthday: data.dateOfBirth || "",
          email: data.email || "",
          phone: data.phone || "",
          cover: data.images?.cover
            ? `/api/profile/images/cover?v=${data.revision}`
              : null,
          avatar: data.images?.avatar
            ? `/api/profile/images/avatar?v=${data.revision}`
            : null,
          visibility: {
            contact: Boolean(data.showContact),
            birthday: Boolean(data.showBirthday),
          },
          displayName: name,
        };
        setDbDisplayName(name);
        setRevision(Number(data.revision || 0));
        setProfile(mapped);
        setDraft(mapped);
        setDbMode(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const self = selected === "self";
  const family = null;
  const fullName = dbDisplayName || "";
  const initials = self
    ? fullName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
    : family?.initials;
  const uid = profile.uid || "";
  const avatarSrc = profile.avatar;
  const ownPosts = sortPosts(posts.filter((post) => post.author.id === (self ? profile.id : `member-${selected}`)));

  async function publishShare(post, caption) {
    if (!dbMode || !post?.id) return;
    const author = { id: profile.id, name: fullName, initials };
    const shared = createProfileShare({
      id: makeId(),
      original: post,
      author,
      caption,
      createdAt: new Date().toISOString(),
    });
    if (!shared) return;
    try {
      const response = await fetch(`/api/social-feed/${encodeURIComponent(post.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "shareToProfile", note: caption || post.content || "" }) });
      if (!response.ok) throw new Error("shareFailed");
      setPosts((all) => [shared, ...all]);
    } catch { toast.error(t("errors.serverError")); }
  }

  function pickImage(key, event) {
    const image = event.target.files?.[0];
    if (!image || !image.type.startsWith("image/") || !dbMode || !["avatar", "cover"].includes(key)) return;
    {
      const formData = new FormData();
      formData.append("file", image);
      fetch(`/api/profile/images/${key}`, { method: "PUT", body: formData })
        .then(async (res) => {
          if (!res.ok) throw new Error("profileImageSaveFailed");
          const data = await res.json();
          setProfile((current) => ({ ...current, [key]: `/api/profile/images/${key}?v=${data.revision}` }));
          toast.success(t("saved"));
        })
        .catch(() => toast.error(t("errors.serverError")));
    }
    event.target.value = "";
  }

  async function save(event) {
    event.preventDefault();
    if (!dbMode) return;
    const nextProfile = { ...draft, cover: profile.cover, avatar: profile.avatar };
    try {
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: nextProfile.displayName || fullName,
            dateOfBirth: nextProfile.birthday || null,
            bio: nextProfile.bio || "",
            location: nextProfile.location || "",
            occupation: nextProfile.occupation || "",
            education: nextProfile.education || "",
            phone: nextProfile.phone || "",
            visibleToFamily: true,
            showBirthday: Boolean(nextProfile.visibility?.birthday),
            showContact: Boolean(nextProfile.visibility?.contact),
            revision,
          }),
        });
        const data = await res.json().catch(() => null);
      if (!res.ok || data?.revision === undefined) throw new Error("profileSaveFailed");
      setRevision(Number(data.revision));
      setDbDisplayName(data.displayName || nextProfile.displayName || fullName);
      setProfile({ ...nextProfile, displayName: data.displayName || nextProfile.displayName || fullName });
      setDraft({ ...nextProfile, displayName: data.displayName || nextProfile.displayName || fullName });
      setEditing(false);
      toast.success(t("saved"));
    } catch { toast.error(t("errors.serverError")); }
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 pb-10">
      {/* Heirloom Profile Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xs">
        <div className="relative h-36 bg-gradient-to-r from-primary-soft via-[#FAF7F2] to-amber-50 sm:h-44">
          {profile.cover && (
            <Image
              src={profile.cover}
              alt={t("coverAlt")}
              fill
              sizes="(max-width: 1024px) 100vw, 1152px"
              className="object-cover"
              unoptimized={profile.cover.startsWith("data:")}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          {self && (
            <label className="absolute bottom-3 right-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/40 bg-white/92 px-3 text-xs font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-white focus-within:outline-2 focus-within:outline-ring">
              <Camera aria-hidden="true" className="size-3.5 text-primary" />
              {t("changeCover")}
              <input className="sr-only" type="file" accept="image/*" onChange={(event) => pickImage("cover", event)} />
            </label>
          )}
        </div>

        <div className="px-5 pb-6 sm:px-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex min-w-0 items-end gap-4">
              <div className="relative -mt-12 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-surface bg-primary-soft text-section font-semibold text-primary shadow-md sm:size-28">
                {avatarSrc ? (
                  <Image
                    src={avatarSrc}
                    alt={fullName}
                    fill
                    sizes="112px"
                    className="object-cover"
                    unoptimized={avatarSrc.startsWith("data:")}
                  />
                ) : (
                  <span aria-hidden="true">{initials}</span>
                )}
                {self && (
                  <label className="absolute inset-0 flex cursor-pointer items-end justify-center bg-black/50 pb-1.5 text-[11px] font-semibold text-white opacity-0 transition-opacity hover:opacity-100 focus-within:opacity-100">
                    {t("changePhoto")}
                    <input className="sr-only" type="file" accept="image/*" onChange={(event) => pickImage("avatar", event)} />
                  </label>
                )}
              </div>
              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="break-words text-xl font-bold tracking-tight text-foreground sm:text-2xl" lang={self ? "en" : family?.lang || "en"}>
                    {fullName}
                  </h1>
                  <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground" lang="en">
                    {uid}
                  </span>
                </div>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  {self ? profile.bio : t("memberBio")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {self ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 gap-1.5 rounded-xl text-xs"
                    onClick={() => {
                      setDraft(profile);
                      setEditing(true);
                    }}
                  >
                    <Pencil aria-hidden="true" className="size-3.5" />
                    {t("editProfile")}
                  </Button>
                  <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                    <Link href="/emergency-bridge">
                      <QrCode aria-hidden="true" className="size-3.5 text-rose-600" />
                      {t("emergencyQrCard")}
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 gap-1.5 rounded-xl text-xs"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(uid);
                        toast.success(t("copied"));
                      } catch {
                        toast.info(uid);
                      }
                    }}
                  >
                    <Copy aria-hidden="true" className="size-3.5" />
                    {t("copyUid")}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                    <Link href="/messages">
                      <MessageCircle aria-hidden="true" className="size-3.5" />
                      {t("message")}
                    </Link>
                  </Button>
                  <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
                    <Link href="/family-tree">
                      <Network aria-hidden="true" className="size-3.5" />
                      {t("viewInTree")}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs sm:p-6" aria-labelledby="profile-about-heading">
            <h2 id="profile-about-heading" className="text-section font-semibold text-foreground">{t("about")}</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <ProfileFact icon={MapPin} label={t("location")} value={self ? profile.location : t("private")} />
              <ProfileFact label={t("occupation")} value={self ? profile.occupation : t("familyMember")} />
              <ProfileFact label={t("education")} value={self ? profile.education : t("private")} />
              {self && profile.birthday && <ProfileFact icon={CalendarDays} label={t("birthday")} value={new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date(`${profile.birthday}T12:00:00`))} />}
              {self && (
                <ProfileFact
                  label={t("contact")}
                  value={
                    <>
                      <span>{profile.email}</span>
                      <br />
                      <span>{profile.phone}</span>
                      {!profile.visibility.contact && (
                        <span className="ml-2 text-xs text-muted-foreground">({t("privateToFamily")})</span>
                      )}
                    </>
                  }
                />
              )}
            </dl>
            <p className="mt-5 flex items-start gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              {t("privacyNote")}
            </p>
          </section>

          <section className="space-y-4" aria-labelledby="profile-posts-heading">
            <h2 id="profile-posts-heading" className="text-section font-semibold text-foreground">{t("posts")}</h2>
            {ownPosts.length ? (
              ownPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={{ id: profile.id, name: fullName, initials }}
                  shareCount={getShareCount(posts, post.id)}
                  onShare={publishShare}
                  onEdit={(id, content) =>
                    self && setPosts((all) => editPost(all, id, profile.id, content, new Date().toISOString()))
                  }
                  onDelete={(id) => self && setPosts((all) => deletePost(all, id, profile.id))}
                  onCommentAdd={(id, content) =>
                    setPosts((all) =>
                      addComment(all, id, {
                        id: makeId(),
                        author: { id: profile.id, name: fullName, initials },
                        content,
                        createdAt: new Date().toISOString(),
                        updatedAt: null,
                      }),
                    )
                  }
                  onCommentEdit={(postId, id, content) =>
                    setPosts((all) => editComment(all, postId, id, profile.id, content, new Date().toISOString()))
                  }
                  onCommentDelete={(postId, id) =>
                    setPosts((all) => deleteComment(all, postId, id, profile.id))
                  }
                />
              ))
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-surface p-5">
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
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs" aria-labelledby="profile-family-heading">
            <h2 id="profile-family-heading" className="text-sm font-bold text-foreground">{t("familyConnections")}</h2>
            <div className="mt-3 space-y-1.5">
              <p className="text-xs text-muted-foreground">{t("noPosts")}</p>
            </div>
            {!self && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected("self")}
                className="mt-3 w-full gap-1.5 rounded-xl text-xs"
              >
                <UserRound className="size-3.5" />
                {t("myProfile")}
              </Button>
            )}
          </section>

          <section className="rounded-2xl border border-border/80 bg-surface p-5 shadow-2xs" aria-labelledby="profile-upcoming-heading">
            <h2 id="profile-upcoming-heading" className="flex items-center gap-2 text-sm font-bold text-foreground">
              <span className="flex size-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700">
                <CalendarDays aria-hidden="true" className="size-4" />
              </span>
              {t("upcoming")}
            </h2>
            <p className="mt-3 text-sm font-semibold text-foreground">{t("upcomingEvent")}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date("2026-12-18T12:00:00"))}
            </p>
          </section>
        </aside>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t("editProfile")}</DialogTitle>
            <DialogDescription>{t("editDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <label className="block text-xs font-semibold">
              {t("name")}
              <Input className="mt-1 rounded-xl" value={draft.displayName || fullName} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} required maxLength={120} />
            </label>
            {[
              ["bio", "bio"],
              ["location", "location"],
              ["occupation", "occupation"],
              ["education", "education"],
              ["birthday", "birthday"],
              ["email", "email"],
              ["phone", "phone"],
            ].map(([key, label]) => (
              <label key={key} className="block text-xs font-semibold">
                {t(label)}
                {key === "bio" ? (
                  <Textarea className="mt-1 rounded-xl" value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
                ) : (
                  <Input
                    className="mt-1 rounded-xl"
                    type={key === "birthday" ? "date" : "text"}
                    value={draft[key]}
                    onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                  />
                )}
              </label>
            ))}
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold">{t("fieldVisibility")}</legend>
              {[
                ["birthday", "birthday"],
                ["contact", "contact"],
              ].map(([key, label]) => (
                <label key={key} className="flex min-h-10 items-center gap-3 text-xs">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={draft.visibility[key]}
                    onChange={(event) =>
                      setDraft({ ...draft, visibility: { ...draft.visibility, [key]: event.target.checked } })
                    }
                  />
                  {t("showField", { field: t(label) })}
                </label>
              ))}
            </fieldset>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" className="rounded-xl" onClick={() => setEditing(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" className="rounded-xl">{t("save")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function ProfileFact({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon aria-hidden="true" className="size-3.5 text-primary" />}
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-semibold text-foreground">{value}</dd>
    </div>
  );
}
