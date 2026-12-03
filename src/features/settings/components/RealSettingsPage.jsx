"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, ChevronRight, Globe2, LockKeyhole, Palette, ShieldCheck, UserRound } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { authClient } from "@/features/auth/authClient";
import { profileRequest, updateProfile } from "@/features/profile/client";

const SECTIONS = [
  { key: "account", icon: UserRound },
  { key: "privacy", icon: ShieldCheck },
  { key: "security", icon: LockKeyhole },
  { key: "preferences", icon: Palette },
  { key: "more", icon: Bell },
];
const PRIVACY_KEYS = ["visibleToFamily", "showBirthday", "showContact"];
const ALERT_KEYS = ["familyInvitationAlerts", "familyReviewAlerts"];

export function RealSettingsPage({ initial = "account" }) {
  const t = useTranslations("RealSettings");
  const locale = useLocale();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [section, setSection] = useState(initial);
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [sessions, setSessions] = useState(null);
  const [accountSettings, setAccountSettings] = useState(null);
  const [alertDraft, setAlertDraft] = useState(null);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    profileRequest("/api/profile").then((data) => {
      if (active) { setProfile(data); setDraft(Object.fromEntries(PRIVACY_KEYS.map((key) => [key, data[key]]))); }
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    profileRequest("/api/settings").then((data) => {
      if (active) { setAccountSettings(data); setAlertDraft(Object.fromEntries(ALERT_KEYS.map((key) => [key, data[key]]))); }
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (section !== "security") return;
    let active = true;
    authClient.listSessions().then(({ data, error: failure }) => {
      if (active) { setSessions(failure ? [] : data || []); if (failure) setError("sessionsUnavailable"); }
    }).catch(() => { if (active) setError("sessionsUnavailable"); });
    return () => { active = false; };
  }, [section]);

  const changed = profile && draft && PRIVACY_KEYS.some((key) => profile[key] !== draft[key]);
  const alertsChanged = accountSettings && alertDraft && ALERT_KEYS.some((key) => accountSettings[key] !== alertDraft[key]);
  const errorMessage = error ? (["OWNERSHIP_REQUIRED", "ownershipRequired"].includes(error)
    ? t("ownershipRequired", { count: accountSettings?.ownedSpaces.length || 1 })
    : error === "deleteConfirmationMismatch" ? t("deleteConfirmationError")
      : t.has(`errors.${error}`) ? t(`errors.${error}`) : t("errors.generic")) : "";

  function select(key) { setSection(key); setError(""); setNotice(""); }

  async function savePrivacy() {
    if (!changed || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateProfile({ ...profile, ...draft, revision: profile.revision });
      setProfile(updated);
      setDraft(Object.fromEntries(PRIVACY_KEYS.map((key) => [key, updated[key]])));
      setNotice(t("privacySaved"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function changePassword(event) {
    event.preventDefault();
    if (busy) return;
    if (newPassword.length < 8 || newPassword.length > 128) { setError("passwordLength"); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (result.error) throw new Error(result.error.code || "generic");
      setCurrentPassword(""); setNewPassword(""); setNotice(t("passwordSaved"));
      const refreshed = await authClient.listSessions();
      if (!refreshed.error) setSessions(refreshed.data || []);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function endOtherSessions() {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await authClient.revokeOtherSessions();
      if (result.error) throw new Error(result.error.code || "generic");
      const refreshed = await authClient.listSessions();
      if (refreshed.error) throw new Error("sessionsUnavailable");
      setSessions(refreshed.data || []); setNotice(t("sessionsEnded"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function saveAlerts() {
    if (!alertsChanged || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await profileRequest("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...alertDraft, revision: accountSettings.revision }) });
      setAccountSettings(updated);
      setAlertDraft(Object.fromEntries(ALERT_KEYS.map((key) => [key, updated[key]])));
      setNotice(t("alertsSaved"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function downloadAccountData() {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await profileRequest("/api/settings/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `familytree-account-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(t("downloadStarted"));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    if (busy || !profile || !accountSettings) return;
    if (accountSettings.ownedSpaces.length) { setError("ownershipRequired"); return; }
    if (deleteEmail.trim() !== profile.email || !deletePassword) { setError("deleteConfirmationMismatch"); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await authClient.deleteUser({ password: deletePassword });
      if (result.error) throw new Error(result.error.code || "generic");
      setDeletePassword(""); router.replace("/"); router.refresh();
    } catch (failure) { setError(failure.message); setBusy(false); }
  }

  return <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-12">
    <header className="rounded-2xl border bg-card p-5 sm:p-7">
      <p className="text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p>
      <h1 className="mt-1 text-page font-bold">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-body text-muted-foreground">{t("description")}</p>
    </header>
    <div className="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label={t("navigation")} className="rounded-xl border bg-card p-2">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">{SECTIONS.map(({ key, icon: Icon }) => <button key={key} type="button" aria-current={section === key ? "page" : undefined} onClick={() => select(key)} className={`flex min-h-12 items-center gap-3 rounded-lg px-3 text-left text-caption font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${section === key ? "bg-primary-soft text-primary" : "text-foreground hover:bg-accent"}`}><Icon aria-hidden="true" className="size-4 shrink-0" /><span className="flex-1">{t(`sections.${key}`)}</span><ChevronRight aria-hidden="true" className="hidden size-4 lg:block" /></button>)}</div>
      </nav>
      <div className="min-w-0 space-y-4" aria-live="polite">
        {error && <p role="alert" className="rounded-lg border border-destructive bg-card p-3 text-caption text-destructive">{errorMessage}</p>}
        {notice && <p role="status" className="rounded-lg bg-success-soft p-3 text-caption text-success">{notice}</p>}
        {section === "account" && <SettingsCard title={t("sections.account")} description={t("accountIntro")}>
          {profile ? <><InfoRow label={t("name")} value={profile.displayName} lang={/[\u0980-\u09ff]/.test(profile.displayName) ? "bn" : locale} /><InfoRow label={t("email")} value={profile.email} /><InfoRow label={t("phone")} value={profile.phone || t("notAdded")} /><InfoRow label={t("accountId")} value={profile.id} lang="en" /><p className="pt-2 text-caption text-muted-foreground">{t("accountIdHint")}</p><Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(profile.id); setNotice(t("accountIdCopied")); } catch { setError("copyFailed"); } }}>{t("copyAccountId")}</Button><p className="pt-2 text-caption text-muted-foreground">{t("emailNote")}</p><Button asChild variant="outline"><Link href="/profile">{t("editProfile")}</Link></Button></> : <p role="status" className="text-caption text-muted-foreground">{t("loading")}</p>}
        </SettingsCard>}
        {section === "privacy" && <SettingsCard title={t("sections.privacy")} description={t("privacyIntro")}>
          {draft ? <><div className="divide-y">{PRIVACY_KEYS.map((key) => <div key={key} className="flex min-h-20 items-center justify-between gap-5 py-3"><div><Label htmlFor={`privacy-${key}`} className="text-nav font-medium">{t(`privacy.${key}.title`)}</Label><p id={`privacy-${key}-description`} className="mt-1 max-w-lg text-caption text-muted-foreground">{t(`privacy.${key}.description`)}</p></div><Switch id={`privacy-${key}`} aria-describedby={`privacy-${key}-description`} checked={draft[key]} disabled={busy} onCheckedChange={(value) => setDraft((current) => ({ ...current, [key]: value }))} /></div>)}</div><div className="flex flex-wrap items-center justify-between gap-3 pt-2"><p className="text-caption text-muted-foreground">{t("privacyNote")}</p><Button disabled={!changed || busy} onClick={savePrivacy}>{busy ? t("saving") : t("saveChanges")}</Button></div></> : <p role="status" className="text-caption text-muted-foreground">{t("loading")}</p>}
        </SettingsCard>}
        {section === "security" && <><SettingsCard title={t("passwordTitle")} description={t("passwordIntro")}><form onSubmit={changePassword} className="max-w-md space-y-4"><div><Label htmlFor="current-password">{t("currentPassword")}</Label><Input id="current-password" className="mt-1" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></div><div><Label htmlFor="new-password">{t("newPassword")}</Label><Input id="new-password" className="mt-1" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><p className="mt-1 text-caption text-muted-foreground">{t("passwordHint")}</p></div><Button type="submit" disabled={busy}>{busy ? t("saving") : t("changePassword")}</Button></form></SettingsCard>
          <SettingsCard title={t("sessionsTitle")} description={t("sessionsIntro")}><p className="text-caption text-muted-foreground">{sessions === null ? t("loading") : t("sessionCount", { count: sessions.length })}</p>{sessions?.map((item) => <div key={item.id} className="mt-3 rounded-lg border bg-muted p-3"><p className="text-caption font-medium">{item.token === session?.session?.token ? t("thisDevice") : t("otherDevice")}</p><p className="mt-1 text-caption text-muted-foreground">{item.userAgent || t("unknownDevice")}</p></div>)}<Button variant="outline" className="mt-4" disabled={busy || !sessions || sessions.length < 2} onClick={endOtherSessions}>{t("endOtherSessions")}</Button></SettingsCard></>}
        {section === "preferences" && <><SettingsCard title={t("appearanceTitle")} description={t("appearanceIntro")}><ThemeSwitcher /></SettingsCard><SettingsCard title={t("languageTitle")} description={t("languageIntro")}><div className="flex items-center gap-3"><Globe2 aria-hidden="true" className="size-5 text-muted-foreground" /><span className="text-caption">{locale === "bn" ? "বাংলা" : "English"}</span><LanguageSwitcher /></div></SettingsCard></>}
        {section === "more" && <>
          <SettingsCard title={t("notificationsTitle")} description={t("alertsIntro")}>
            {alertDraft ? <><div className="divide-y">{ALERT_KEYS.map((key) => <div key={key} className="flex min-h-20 items-center justify-between gap-5 py-3"><div><Label htmlFor={`alert-${key}`} className="text-nav font-medium">{t(`alerts.${key}.title`)}</Label><p id={`alert-${key}-description`} className="mt-1 text-caption text-muted-foreground">{t(`alerts.${key}.description`)}</p></div><Switch id={`alert-${key}`} aria-describedby={`alert-${key}-description`} checked={alertDraft[key]} disabled={busy} onCheckedChange={(value) => setAlertDraft((current) => ({ ...current, [key]: value }))} /></div>)}</div><Button className="mt-4" disabled={!alertsChanged || busy} onClick={saveAlerts}>{busy ? t("saving") : t("saveChanges")}</Button></> : <p role="status" className="text-caption text-muted-foreground">{t("loading")}</p>}
          </SettingsCard>
          <SettingsCard title={t("downloadTitle")} description={t("downloadIntro")}><Button type="button" variant="outline" disabled={busy} onClick={downloadAccountData}>{t("downloadButton")}</Button></SettingsCard>
          <SettingsCard title={t("deleteTitle")} description={t("deleteIntro")}>
            {accountSettings?.ownedSpaces?.length > 0 && <div role="status" className="mb-4 rounded-lg border border-warning bg-warning-soft p-3 text-caption text-warning"><p>{t("ownershipRequired", { count: accountSettings.ownedSpaces.length })}</p><ul className="mt-2 list-inside list-disc">{accountSettings.ownedSpaces.map((item) => <li key={item.id} lang={item.lang}>{item.name}</li>)}</ul><Link href="/family-tree" className="mt-2 inline-block font-semibold underline underline-offset-4">{t("openFamilyTree")}</Link></div>}
            <form onSubmit={deleteAccount} className="max-w-md space-y-4"><div><Label htmlFor="delete-email">{t("confirmDeleteEmail", { email: profile?.email || "" })}</Label><Input id="delete-email" className="mt-1" type="email" autoComplete="off" value={deleteEmail} onChange={(event) => setDeleteEmail(event.target.value)} required /></div><div><Label htmlFor="delete-password">{t("confirmDeletePassword")}</Label><Input id="delete-password" className="mt-1" type="password" autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} required /></div><Button type="submit" variant="destructive" disabled={busy || !profile || !accountSettings || Boolean(accountSettings.ownedSpaces.length) || deleteEmail.trim() !== profile.email || !deletePassword}>{t("deleteButton")}</Button></form>
          </SettingsCard>
        </>}
      </div>
    </div>
  </main>;
}

function SettingsCard({ title, description, children }) {
  return <section className="rounded-xl border bg-card p-5 sm:p-6"><h2 className="text-card-heading font-semibold">{title}</h2>{description && <p className="mt-1 text-caption text-muted-foreground">{description}</p>}<div className="mt-5">{children}</div></section>;
}

function InfoRow({ label, value, lang }) {
  return <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b py-3 first:pt-0 last:border-0"><span className="text-caption text-muted-foreground">{label}</span><span lang={lang} className="break-all text-caption font-medium">{value}</span></div>;
}
