"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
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
import { FAMILY_MEMBERS } from "@/mocks/familyTree";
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

const PROFILE_PORTRAITS = {
  "demo-user-001": "/images/family/Ahsan_Habib_gen3.jpg",
  mariam: "/images/family/Fatemabegum_1stgen.jpg",
  jalal: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
  amina: "/images/family/Aysha_foyez_gen2.jpg",
  rafiq: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
  nila: "/images/family/Rukhsana_ahmed_gen3.jpg",
  sami: "/images/family/Ahsan_Habib_gen3.jpg",
  tara: "/images/family/sufia_hayder_gen3.jpg",
};

const DEMO_PROFILE = {
  id: "demo-user-001",
  initials: "SH",
  bio: "Collecting family stories, grandmother's recipes, and everyday milestones across generations.",
  location: "Dhanmondi, Dhaka, Bangladesh",
  occupation: "Product Designer & Family Historian",
  education: "B.Sc. in Computer Science",
  birthday: "1998-07-18",
  email: "sami.hasan@familytree.app",
  phone: "+880 1711-000101",
  cover: "/images/editorial/heritage-roots.webp",
  avatar: "/images/family/Ahsan_Habib_gen3.jpg",
  visibility: { contact: false, birthday: true },
};

const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export function ProfilePage({ initialMember }) {
  const t = useTranslations("Profile");
  const locale = useLocale();
  const { user } = useDemoUser();
  const { posts, setPosts } = useSocialFeed();
  const [profile, setProfile] = useState(DEMO_PROFILE);
  const [selected, setSelected] = useState(() =>
    FAMILY_MEMBERS.some((member) => member.id === initialMember) ? initialMember : DEMO_PROFILE.id,
  );
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);

  const self = selected === DEMO_PROFILE.id;
  const family = FAMILY_MEMBERS.find((member) => member.id === selected);
  const defaultName =
    user?.firstName && user.firstName !== "Demo" ? `${user.firstName} ${user.lastName || ""}`.trim() : "Sami Hasan";
  const fullName = self ? defaultName : family?.name || "";
  const initials = self
    ? fullName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
    : family?.initials;
  const uid = self ? (user?.uid && user.uid !== "FT-DEMO-001" ? user.uid : "FT-HASAN-006") : family?.uid || "";
  const avatarSrc = self ? profile.avatar : PROFILE_PORTRAITS[selected] || null;
  const ownPosts = sortPosts(posts.filter((post) => post.author.id === (self ? profile.id : `member-${selected}`)));

  function publishShare(post, caption) {
    const author = { id: profile.id, name: fullName, initials };
    const shared = createProfileShare({
      id: makeId(),
      original: post,
      author,
      caption,
      createdAt: new Date().toISOString(),
    });
    if (shared) setPosts((all) => [shared, ...all]);
  }

  function pickImage(key, event) {
    const image = event.target.files?.[0];
    if (!image || !image.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setProfile((current) => ({ ...current, [key]: reader.result }));
    reader.readAsDataURL(image);
    event.target.value = "";
  }

  function save(event) {
    event.preventDefault();
    setProfile((current) => ({ ...draft, cover: current.cover, avatar: current.avatar }));
    setEditing(false);
    toast.success(t("saved"));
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
              {(self || profile.visibility.birthday) && (
                <ProfileFact
                  icon={CalendarDays}
                  label={t("birthday")}
                  value={
                    self
                      ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(
                          new Date(`${profile.birthday}T12:00:00`),
                        )
                      : t("familyMember")
                  }
                />
              )}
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
              {FAMILY_MEMBERS.slice(0, 4).map((member) => {
                const portrait = PROFILE_PORTRAITS[member.id];
                const isSelected = selected === member.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelected(member.id)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                      isSelected ? "bg-primary-soft/75 text-primary" : "hover:bg-secondary-surface/80"
                    }`}
                  >
                    <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-primary-soft ring-2 ring-border/70">
                      {portrait ? (
                        <Image src={portrait} alt={member.name} fill sizes="36px" className="object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-xs font-bold text-primary">
                          {member.initials}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground" lang={member.lang || "en"}>
                      {member.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{t(`relationships.${member.roleKey}`)}</span>
                  </button>
                );
              })}
            </div>
            {!self && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(DEMO_PROFILE.id)}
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
