"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Bell, KeyRound, Network, RefreshCw, ShieldCheck, UsersRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { notificationHref } from "@/features/notifications/client";
import { useNotifications } from "@/features/notifications/context/NotificationContext";

async function readFamilySummary() {
  const paths = ["/api/family-spaces", "/api/family-memberships", "/api/family-invitations"];
  const responses = await Promise.all(paths.map((path) => fetch(path, { credentials: "same-origin", cache: "no-store" })));
  if (responses.some((response) => response.status === 401)) throw new Error("signedOut");
  if (responses.some((response) => !response.ok)) throw new Error("unavailable");
  const [spaces, memberships, invitations] = await Promise.all(responses.map((response) => response.json()));
  return { spaces, memberships, invitations };
}

export function RealDashboardPage() {
  const t = useTranslations("RealDashboard");
  const notices = useTranslations("Notifications");
  const format = useFormatter();
  const { mode, notifications, attentionCount } = useNotifications();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const signedOut = error === "signedOut" || mode === "signedOut";

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try { setSummary(await readFamilySummary()); setError(""); }
    catch (failure) { setError(failure.message === "signedOut" ? "signedOut" : "unavailable"); }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const onFocus = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { window.clearTimeout(initial); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  const spaces = summary?.spaces || [];
  const firstSpace = spaces[0];
  const invitation = summary?.invitations[0];
  const approved = summary?.memberships.find((item) => item.status === "APPROVED");
  const waiting = summary?.memberships.filter((item) => item.status === "PENDING").length || 0;
  const actionable = mode === "real" ? notifications.filter((item) => item.needsAction &&
    !["FAMILY_INVITATION", "JOIN_APPROVED"].includes(item.kind)) : [];
  const recent = mode === "real" ? notifications.slice(0, 3) : [];
  const steps = [];
  if (invitation) steps.push({ key: "invitation", icon: KeyRound, href: "/family-tree?action=join",
    title: t("invitationTitle"), detail: t("invitationDetail"), action: t("joinWithCode"), space: invitation.space });
  if (approved) steps.push({ key: "approved", icon: ShieldCheck, href: "/family-tree",
    title: t("approvedTitle"), detail: t("approvedDetail"), action: t("activateAccess"), space: approved.space });
  for (const item of actionable.slice(0, 2)) steps.push({ key: item.id, icon: Bell, href: notificationHref(item),
    title: notices(`kinds.${item.kind}.title`), detail: notices(`kinds.${item.kind}.description`),
    action: t("reviewRequest"), space: item.space });
  if (!steps.length && summary && !spaces.length) steps.push({ key: "start", icon: Network, href: "/family-tree",
    title: t("startTitle"), detail: t("startDetail"), action: t("startAction") });
  if (!steps.length && firstSpace) {
    const role = summary.memberships.find((item) => item.spaceId === firstSpace.id && item.status === "ACTIVE")?.role;
    if (["OWNER", "ADMIN"].includes(role)) steps.push({ key: "invite", icon: UsersRound,
      href: `/family-tree?space=${encodeURIComponent(firstSpace.id)}&view=access&action=invite`,
      title: t("inviteTitle"), detail: t("inviteDetail"), action: t("inviteAction"), space: firstSpace });
    steps.push({ key: "add", icon: Network, href: `/family-tree?space=${encodeURIComponent(firstSpace.id)}&action=add`,
      title: t("addTitle"), detail: t("addDetail"), action: t("addAction"), space: firstSpace });
  }

  return <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-8">
    <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#1a1122] p-6 text-white shadow-[var(--elevation-large)] sm:p-8">
      <Image src="/images/scenes/hero-family.jpg" alt="" fill priority sizes="(max-width: 1024px) 100vw, 1200px" className="object-cover object-center opacity-50" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#170f1f]/95 via-[#241632]/82 to-[#170f1f]/35" />
      <div className="relative z-10 space-y-2"><p className="text-caption font-semibold tracking-wider text-[#e5bf91]">{t("eyebrow")}</p>
      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{t("title")}</h1><p className="max-w-2xl text-body text-white/80">{t("description")}</p></div>
    </header>
    {(error || signedOut) && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive bg-card p-4"><p className="text-caption text-destructive">{t(signedOut ? "signedOut" : error)}</p>{signedOut ? <Button asChild size="sm"><Link href="/login">{t("signIn")}</Link></Button> : <Button type="button" size="sm" variant="outline" onClick={() => void refresh()}><RefreshCw aria-hidden="true" className="size-4" />{t("retry")}</Button>}</div>}
    {!summary && !error && <p role="status" className="rounded-xl border bg-card p-6 text-caption text-muted-foreground">{t("loading")}</p>}
    {summary && !signedOut && <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-5">
        <Card className="rounded-2xl border border-border/80 bg-card shadow-[var(--elevation-small)] transition-shadow duration-200 hover:shadow-[var(--elevation-medium)]"><CardContent className="space-y-5 p-6 sm:p-8"><div className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary"><Network aria-hidden="true" className="size-6" /></div>
          <div><p className="text-caption font-semibold text-brand-accent-foreground">{t("familyEyebrow")}</p><h2 lang={firstSpace?.lang} className="mt-1 text-section font-semibold">{firstSpace?.name || t("noFamilyTitle")}</h2><p className="mt-2 max-w-xl text-body text-muted-foreground">{t(firstSpace ? "familyDescription" : "noFamilyDescription")}</p></div>
          <div className="flex flex-wrap items-center gap-3"><Button asChild><Link href={firstSpace ? `/family-tree?space=${encodeURIComponent(firstSpace.id)}` : "/family-tree"}>{t(firstSpace ? "openTree" : "startAction")}<ArrowRight aria-hidden="true" className="size-4" /></Link></Button>{waiting > 0 && <p className="text-caption text-muted-foreground">{t("waitingApproval", { count: format.number(waiting) })}</p>}</div>
        </CardContent></Card>
        <section aria-labelledby="real-dashboard-spaces" className="rounded-xl border bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h2 id="real-dashboard-spaces" className="text-section font-semibold">{t("yourSpaces")}</h2><span className="text-caption text-muted-foreground">{format.number(spaces.length)}</span></div>
          {spaces.length ? <ul className="mt-4 divide-y">{spaces.map((space) => <li key={space.id}><Link href={`/family-tree?space=${encodeURIComponent(space.id)}`} className="group flex min-h-16 items-center justify-between gap-3 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-ring"><span lang={space.lang} className="min-w-0 font-medium group-hover:text-primary">{space.name}</span><ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>
            : <p className="mt-3 text-caption text-muted-foreground">{t("noSpaces")}</p>}</section>
        <section aria-labelledby="real-dashboard-updates" className="rounded-xl border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="real-dashboard-updates" className="text-section font-semibold">{t("recentUpdates")}</h2><Button asChild variant="link" size="sm"><Link href="/notifications">{t("viewAll")}</Link></Button></div>
          {recent.length ? <ul className="mt-3 divide-y">{recent.map((item) => <li key={item.id}><Link href={notificationHref(item)} className="group flex min-h-16 items-start gap-3 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-ring"><Bell aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" /><span className="min-w-0 flex-1"><span className="block text-nav font-semibold group-hover:text-primary">{notices(`kinds.${item.kind}.title`)}</span><span lang={item.space.lang} className="mt-1 block text-caption text-muted-foreground">{item.space.name}</span></span>{!item.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label={t("unread")} />}</Link></li>)}</ul>
            : <p className="mt-3 text-caption text-muted-foreground">{t(mode === "loading" ? "loadingUpdates" : mode === "error" ? "updatesUnavailable" : "noUpdates")}</p>}</section>
      </div>
      <aside aria-labelledby="real-dashboard-next" className="lg:sticky lg:top-5"><div className="rounded-xl border bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-2"><h2 id="real-dashboard-next" className="text-section font-semibold">{t("nextSteps")}</h2>{mode === "real" && attentionCount > 0 && <span className="rounded-full bg-primary-soft px-2.5 py-1 text-caption font-semibold text-primary">{format.number(attentionCount)}</span>}</div><p className="mt-2 text-caption text-muted-foreground">{t("nextStepsDescription")}</p>
        <div className="mt-4 space-y-3">{steps.slice(0, 3).map((step) => <div key={step.key} className="rounded-lg border bg-secondary-surface p-4"><step.icon aria-hidden="true" className="size-5 text-primary" /><h3 className="mt-3 text-nav font-semibold">{step.title}</h3>{step.space && <p lang={step.space.lang} className="mt-1 text-caption font-medium">{step.space.name}</p>}<p className="mt-1 text-caption text-muted-foreground">{step.detail}</p><Button asChild variant="link" size="sm" className="mt-2 h-auto min-h-11 px-0"><Link href={step.href}>{step.action}<ArrowRight aria-hidden="true" className="size-4" /></Link></Button></div>)}</div>
        {refreshing && <p role="status" className="mt-3 text-timestamp text-muted-foreground">{t("refreshing")}</p>}
      </div></aside>
    </div>}
  </main>;
}
