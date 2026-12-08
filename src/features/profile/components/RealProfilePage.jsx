"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Camera, Pencil, QrCode, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { notifyProfileUpdated, profileRequest, updateProfile } from "../client";

function initials(name) {
  return name.trim().split(/\s+/).map((part) => Array.from(part)[0]).slice(0, 2).join("");
}

function formattedDate(value, locale) {
  return value ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)) : null;
}

export function RealProfilePage({ initialMember }) {
  const t = useTranslations("Profile");
  const real = useTranslations("RealProfile");
  const locale = useLocale();
  const [profile, setProfile] = useState(null);
  const [connections, setConnections] = useState([]);
  const [memberId, setMemberId] = useState(typeof initialMember === "string" ? initialMember : "");
  const [member, setMember] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([profileRequest("/api/profile"), profileRequest("/api/profile/connections")])
      .then(([own, links]) => { if (active) { setProfile(own); setConnections(links); } })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!memberId) return undefined;
    let active = true;
    profileRequest(`/api/profile/people/${encodeURIComponent(memberId)}`)
      .then((result) => { if (active) { setMember(result); setError(""); } })
      .catch((failure) => { if (active) { setMember(null); setError(failure.message); } });
    return () => { active = false; };
  }, [memberId]);

  const shown = memberId ? member?.personId === memberId ? member : null : profile;
  const name = memberId ? shown?.name : shown?.displayName;
  const avatar = shown?.images?.avatar;
  const cover = shown?.images?.cover;
  const displayLang = /[\u0980-\u09ff]/.test(name || "") ? "bn" : locale;

  function errorText() {
    return real.has(`errors.${error}`) ? real(`errors.${error}`) : real("errors.generic");
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !draft) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateProfile({ ...draft, revision: profile.revision });
      setProfile(updated);
      notifyProfileUpdated(updated);
      setEditing(false);
      setNotice(real("saved"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function upload(kind, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await profileRequest(`/api/profile/images/${kind}`, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      setProfile(await profileRequest("/api/profile"));
      setNotice(real("imageSaved"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function removeImage(kind) {
    setBusy(true); setError(""); setNotice("");
    try {
      await profileRequest(`/api/profile/images/${kind}`, { method: "DELETE" });
      setProfile(await profileRequest("/api/profile"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
    {error && <p role="alert" className="rounded-lg border border-destructive bg-card p-3 text-caption text-destructive">{errorText()}</p>}
    {notice && <p role="status" className="rounded-lg border border-success bg-success-soft p-3 text-caption text-success">{notice}</p>}
    {!profile ? <p role="status" className="text-muted-foreground">{real("loading")}</p> : <>
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="relative h-28 bg-primary-soft sm:h-36">
          {cover && <Image src={cover} alt={t("coverAlt")} fill sizes="(max-width: 640px) 100vw, 1200px" unoptimized className="object-cover" />}
          {!memberId && <div className="absolute bottom-3 right-3 flex flex-wrap gap-2"><label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 text-caption font-medium focus-within:outline-2 focus-within:outline-ring"><Camera aria-hidden="true" className="size-4" />{t("changeCover")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(event) => upload("cover", event)} /></label>{cover && <Button size="sm" variant="outline" disabled={busy} onClick={() => removeImage("cover")}>{real("removeCover")}</Button>}</div>}
        </div>
        <div className="px-5 pb-6 sm:px-8"><div className="flex flex-wrap items-end justify-between gap-4"><div className="flex min-w-0 items-end gap-4"><div className="relative -mt-10 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary-soft text-section font-semibold text-primary sm:size-24">{avatar ? <Image src={avatar} alt={t("avatarAlt")} fill sizes="96px" unoptimized className="object-cover" /> : <span aria-hidden="true">{initials(name || "?")}</span>}{!memberId && <label className="absolute inset-0 flex cursor-pointer items-end justify-center bg-foreground/55 pb-1 text-timestamp text-background opacity-0 hover:opacity-100 focus-within:opacity-100">{t("changePhoto")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(event) => upload("avatar", event)} /></label>}</div><div className="min-w-0 pb-1"><p className="text-caption font-semibold text-brand-accent-foreground">{t("profileEyebrow")}</p><h1 className="break-words text-page font-bold" lang={displayLang}>{name || real("loading")}</h1>{!memberId && <p className="text-caption text-muted-foreground">{profile.email}</p>}</div></div>{!memberId && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setDraft(profile); setEditing(true); }}><Pencil aria-hidden="true" className="size-4" />{t("editProfile")}</Button><Button asChild variant="outline"><Link href="/emergency-bridge"><QrCode aria-hidden="true" className="size-4" />{t("emergencyQrCard")}</Link></Button></div>}</div><p className="mt-4 max-w-2xl text-body text-muted-foreground" lang={displayLang}>{shown?.bio || (shown?.private ? real("privateMember") : real("noBio"))}</p>{!memberId && avatar && <Button size="sm" variant="link" disabled={busy} onClick={() => removeImage("avatar")}>{real("removePhoto")}</Button>}</div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"><section className="rounded-xl border bg-card p-5 sm:p-6"><h2 className="text-section font-semibold">{t("about")}</h2>{shown && !shown.private ? <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2"><ProfileFact label={t("location")} value={shown.location} empty={real("notProvided")} /><ProfileFact label={t("occupation")} value={shown.occupation} empty={real("notProvided")} /><ProfileFact label={t("education")} value={shown.education} empty={real("notProvided")} /><ProfileFact label={t("birthday")} value={formattedDate(shown.dateOfBirth, locale)} empty={memberId ? t("private") : real("notProvided")} />{!memberId && <ProfileFact label={t("email")} value={profile.email} />}{(memberId ? shown.phone !== null : true) && <ProfileFact label={t("phone")} value={shown.phone} empty={real("notProvided")} />}</dl> : <p className="mt-4 text-caption text-muted-foreground">{real("privateMember")}</p>}<p className="mt-6 flex items-start gap-2 border-t pt-4 text-caption text-muted-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{real("privacyNote")}</p></section>
      <aside className="rounded-xl border bg-card p-5"><h2 className="flex items-center gap-2 text-card-heading font-semibold"><UsersRound aria-hidden="true" className="size-5 text-primary" />{t("familyConnections")}</h2>{connections.length ? <div className="mt-3 space-y-1">{connections.map((person) => <button key={person.id} type="button" onClick={() => { setMemberId(person.id); setMember(null); setNotice(""); }} className="flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption text-primary">{initials(person.name)}</span><span lang={person.lang} className="min-w-0 flex-1 truncate text-caption font-medium">{person.name}</span></button>)}</div> : <p className="mt-3 text-caption text-muted-foreground">{real("noConnections")}</p>}{memberId && <Button variant="link" className="mt-3 px-0" onClick={() => { setMemberId(""); setMember(null); setNotice(""); }}>{t("myProfile")}</Button>}<Button asChild variant="outline" className="mt-3 w-full"><Link href="/family-tree">{t("viewInTree")}</Link></Button></aside></div>
    </>}

    <Dialog open={editing} onOpenChange={setEditing}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{t("editProfile")}</DialogTitle><DialogDescription>{real("editDescription")}</DialogDescription></DialogHeader>{draft && <form onSubmit={save} className="space-y-4"><ProfileInput id="real-profile-name" label={real("name")} value={draft.displayName} maxLength={120} onChange={(value) => setDraft({ ...draft, displayName: value })} required /><div className="grid gap-3 sm:grid-cols-2"><ProfileInput id="real-profile-birthday" label={t("birthday")} type="date" value={draft.dateOfBirth || ""} onChange={(value) => setDraft({ ...draft, dateOfBirth: value })} required /><ProfileInput id="real-profile-phone" label={t("phone")} value={draft.phone} maxLength={40} onChange={(value) => setDraft({ ...draft, phone: value })} /></div><div><Label htmlFor="real-profile-bio">{t("bio")}</Label><Textarea id="real-profile-bio" className="mt-1" maxLength={500} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} /></div><div className="grid gap-3 sm:grid-cols-2"><ProfileInput id="real-profile-location" label={t("location")} value={draft.location} maxLength={120} onChange={(value) => setDraft({ ...draft, location: value })} /><ProfileInput id="real-profile-occupation" label={t("occupation")} value={draft.occupation} maxLength={120} onChange={(value) => setDraft({ ...draft, occupation: value })} /><ProfileInput id="real-profile-education" label={t("education")} value={draft.education} maxLength={160} onChange={(value) => setDraft({ ...draft, education: value })} /></div><p className="text-caption text-muted-foreground">{real("emailSeparate", { email: profile.email })}</p><fieldset className="space-y-2"><legend className="text-nav font-semibold">{t("fieldVisibility")}</legend>{[["visibleToFamily", real("visibleToFamily")], ["showBirthday", t("showField", { field: t("birthday") })], ["showContact", t("showField", { field: t("phone") })]].map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-3 text-caption"><input type="checkbox" className="size-4 accent-primary" checked={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })} />{label}</label>)}</fieldset><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(false)}>{t("cancel")}</Button><Button type="submit" disabled={busy}>{t("save")}</Button></div></form>}</DialogContent></Dialog>
  </main>;
}

function ProfileFact({ label, value, empty }) {
  return <div className="min-w-0"><dt className="text-caption text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-nav font-medium">{value || empty}</dd></div>;
}

function ProfileInput({ id, label, value, onChange, type = "text", maxLength, required }) {
  return <div><Label htmlFor={id}>{label}</Label><Input id={id} className="mt-1" type={type} value={value || ""} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} required={required} /></div>;
}
