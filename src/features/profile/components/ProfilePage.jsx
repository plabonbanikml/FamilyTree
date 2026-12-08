"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { useDemoUser } from "@/features/auth/hooks/useDemoUser";
import { PostCard } from "@/features/social-feed/components/PostCard";
import { createProfileShare, addComment, editPost, deletePost, editComment, deleteComment, getShareCount, sortPosts } from "@/features/social-feed/utils/feed";
import { FAMILY_MEMBERS } from "@/mocks/familyTree";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CalendarDays, Camera, Copy, MapPin, MessageCircle, Network, Pencil, QrCode, ShieldCheck, Newspaper } from "lucide-react";

const DEMO_PROFILE = {
  id: "demo-user-001", initials: "DU",
  bio: "Collecting family stories, recipes, and small everyday memories.",
  location: "Dhaka, Bangladesh", occupation: "University student",
  education: "CSE3422 Software Engineering Lab", birthday: "2003-07-18",
  email: "demo@example.com", phone: "+880 1700 000 001",
  cover: "", avatar: "", visibility: { contact: false, birthday: true },
};
const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export function ProfilePage({ initialMember }) {
  const t = useTranslations("Profile");
  const locale = useLocale();
  const { user } = useDemoUser();
  const { posts, setPosts } = useSocialFeed();
  const [profile, setProfile] = useState(DEMO_PROFILE);
  const [selected, setSelected] = useState(() => {
    return FAMILY_MEMBERS.some((member) => member.id === initialMember) ? initialMember : DEMO_PROFILE.id;
  });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [notice, setNotice] = useState("");

  const self = selected === DEMO_PROFILE.id;
  const family = FAMILY_MEMBERS.find((member) => member.id === selected);
  const fullName = self ? `${user?.firstName || "Demo"} ${user?.lastName || "User"}` : family?.name || "";
  const initials = self ? fullName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("") : family?.initials;
  const uid = self ? user?.uid || profile.id : family?.uid || "";
  const ownPosts = sortPosts(posts.filter((post) => post.author.id === (self ? profile.id : `member-${selected}`)));

  function publishShare(post, caption) {
    const author = { id: profile.id, name: fullName, initials };
    const shared = createProfileShare({ id: makeId(), original: post, author, caption, createdAt: new Date().toISOString() });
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
    setNotice(t("saved"));
  }

  return <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="relative h-28 bg-primary-soft sm:h-36">
        {self && profile.cover && <img src={profile.cover} alt={t("coverAlt")} className="size-full object-cover" />}
        {self && <label className="absolute bottom-3 right-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 text-caption font-medium shadow-sm focus-within:outline-2 focus-within:outline-ring">
          <Camera aria-hidden="true" className="size-4" />{t("changeCover")}
          <input className="sr-only" type="file" accept="image/*" onChange={(event) => pickImage("cover", event)} />
        </label>}
      </div>
      <div className="px-5 pb-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 items-end gap-4">
            <div className="relative -mt-10 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary-soft text-section font-semibold text-primary sm:size-24">
              {self && profile.avatar ? <img src={profile.avatar} alt={t("avatarAlt")} className="size-full object-cover" /> : <span aria-hidden="true">{initials}</span>}
              {self && <label className="absolute inset-0 flex cursor-pointer items-end justify-center bg-foreground/55 pb-1 text-timestamp text-background opacity-0 transition-opacity hover:opacity-100 focus-within:opacity-100">
                {t("changePhoto")}<input className="sr-only" type="file" accept="image/*" onChange={(event) => pickImage("avatar", event)} />
              </label>}
            </div>
            <div className="min-w-0 pb-1"><p className="text-caption font-semibold text-brand-accent-foreground">{t("profileEyebrow")}</p><h1 className="break-words text-page font-bold" lang={self ? "en" : family?.lang || "en"}>{fullName}</h1><p className="text-caption text-muted-foreground" lang="en">{uid}</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {self ? <><Button variant="outline" onClick={() => { setDraft(profile); setEditing(true); }}><Pencil aria-hidden="true" className="size-4" />{t("editProfile")}</Button><Button asChild variant="outline"><Link href="/emergency-bridge"><QrCode aria-hidden="true" className="size-4" />{t("emergencyQrCard")}</Link></Button><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(uid); setNotice(t("copied")); } catch { setNotice(""); } }}><Copy aria-hidden="true" className="size-4" />{t("copyUid")}</Button></> : <><Button asChild variant="outline"><Link href="/messages"><MessageCircle aria-hidden="true" className="size-4" />{t("message")}</Link></Button><Button asChild><Link href="/family-tree"><Network aria-hidden="true" className="size-4" />{t("viewInTree")}</Link></Button></>}
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-body text-muted-foreground">{self ? profile.bio : t("memberBio")}</p>
        {notice && <p role="status" className="mt-2 text-caption text-success">{notice}</p>}
      </div>
    </section>

    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-5">
        <section className="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="profile-about-heading">
          <h2 id="profile-about-heading" className="text-section font-semibold">{t("about")}</h2>
          <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <ProfileFact icon={MapPin} label={t("location")} value={self ? profile.location : t("private")} />
            <ProfileFact label={t("occupation")} value={self ? profile.occupation : t("familyMember")} />
            <ProfileFact label={t("education")} value={self ? profile.education : t("private")} />
            {(self || profile.visibility.birthday) && <ProfileFact icon={CalendarDays} label={t("birthday")} value={self ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date(`${profile.birthday}T12:00:00`)) : t("familyMember")} />}
            {self && <ProfileFact label={t("contact")} value={<><span>{profile.email}</span><br /><span>{profile.phone}</span>{!profile.visibility.contact && <span className="ml-2 text-caption text-muted-foreground">({t("privateToFamily")})</span>}</>} />}
          </dl>
          <p className="mt-6 flex items-start gap-2 border-t pt-4 text-caption text-muted-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{t("privacyNote")}</p>
        </section>

        <section className="space-y-4" aria-labelledby="profile-posts-heading">
          <h2 id="profile-posts-heading" className="text-section font-semibold">{t("posts")}</h2>
          {ownPosts.length ? ownPosts.map((post) => <PostCard key={post.id} post={post} currentUser={{ id: profile.id, name: fullName, initials }} shareCount={getShareCount(posts, post.id)} onShare={publishShare} onEdit={(id, content) => self && setPosts((all) => editPost(all, id, profile.id, content, new Date().toISOString()))} onDelete={(id) => self && setPosts((all) => deletePost(all, id, profile.id))} onCommentAdd={(id, content) => setPosts((all) => addComment(all, id, { id: makeId(), author: { id: profile.id, name: fullName, initials }, content, createdAt: new Date().toISOString(), updatedAt: null }))} onCommentEdit={(postId, id, content) => setPosts((all) => editComment(all, postId, id, profile.id, content, new Date().toISOString()))} onCommentDelete={(postId, id) => setPosts((all) => deleteComment(all, postId, id, profile.id))} />) : <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed bg-card p-5"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary"><Newspaper aria-hidden="true" className="size-5" /></span><p className="text-caption text-muted-foreground">{t("noPosts")}</p></div><Button asChild variant="outline" size="sm"><Link href="/social-feed">{t("browseFeed")}</Link></Button></div>}
        </section>
      </div>

      <aside className="space-y-5">
        <section className="rounded-xl border bg-card p-5" aria-labelledby="profile-family-heading"><h2 id="profile-family-heading" className="text-card-heading font-semibold">{t("familyConnections")}</h2><div className="mt-3 space-y-1">{FAMILY_MEMBERS.slice(0, 4).map((member) => <button key={member.id} type="button" onClick={() => { setSelected(member.id); setNotice(""); }} aria-current={selected === member.id ? "true" : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-md px-2 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring ${selected === member.id ? "bg-primary-soft" : ""}`}><Avatar className="size-9"><AvatarFallback className="bg-primary-soft text-caption text-primary">{member.initials}</AvatarFallback></Avatar><span className="min-w-0 flex-1 truncate text-caption font-medium" lang={member.lang || "en"}>{member.name}</span><span className="text-timestamp text-muted-foreground">{t(`relationships.${member.roleKey}`)}</span></button>)}</div><button type="button" onClick={() => { setSelected(DEMO_PROFILE.id); setNotice(""); }} className="mt-3 rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("myProfile")}</button></section>
        <section className="rounded-xl border bg-card p-5" aria-labelledby="profile-upcoming-heading"><h2 id="profile-upcoming-heading" className="flex items-center gap-2 text-card-heading font-semibold"><CalendarDays aria-hidden="true" className="size-5 text-primary" />{t("upcoming")}</h2><p className="mt-4 text-nav font-medium">{t("upcomingEvent")}</p><p className="mt-1 text-caption text-muted-foreground">{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(new Date("2026-12-06T12:00:00"))}</p></section>
      </aside>
    </div>

    <Dialog open={editing} onOpenChange={setEditing}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{t("editProfile")}</DialogTitle><DialogDescription>{t("editDescription")}</DialogDescription></DialogHeader><form onSubmit={save} className="space-y-3">{[["bio", "bio"], ["location", "location"], ["occupation", "occupation"], ["education", "education"], ["birthday", "birthday"], ["email", "email"], ["phone", "phone"]].map(([key, label]) => <label key={key} className="block text-caption">{t(label)}{key === "bio" ? <Textarea className="mt-1" value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /> : <Input className="mt-1" type={key === "birthday" ? "date" : "text"} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />}</label>)}<fieldset className="space-y-2"><legend className="text-nav font-semibold">{t("fieldVisibility")}</legend>{[["birthday", "birthday"], ["contact", "contact"]].map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-3 text-caption"><input type="checkbox" className="size-4 accent-primary" checked={draft.visibility[key]} onChange={(event) => setDraft({ ...draft, visibility: { ...draft.visibility, [key]: event.target.checked } })} />{t("showField", { field: t(label) })}</label>)}</fieldset><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(false)}>{t("cancel")}</Button><Button type="submit">{t("save")}</Button></div></form></DialogContent></Dialog>
  </main>;
}

function ProfileFact({ icon: Icon, label, value }) {
  return <div className="min-w-0"><dt className="flex items-center gap-2 text-caption text-muted-foreground">{Icon && <Icon aria-hidden="true" className="size-4" />}{label}</dt><dd className="mt-1 break-words text-nav font-medium">{value}</dd></div>;
}
