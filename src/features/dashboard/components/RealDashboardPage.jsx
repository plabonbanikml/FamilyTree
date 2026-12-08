"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  KeyRound,
  MessagesSquare,
  Network,
  QrCode,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { notificationHref } from "@/features/notifications/client";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { useUnreadMessages } from "@/features/messaging/useUnreadMessages";

async function readFamilySummary() {
  const paths = [
    "/api/family-spaces",
    "/api/family-memberships",
    "/api/family-invitations",
  ];
  const responses = await Promise.all(
    paths.map((path) =>
      fetch(path, { credentials: "same-origin", cache: "no-store" })
    )
  );
  if (responses.some((response) => response.status === 401))
    throw new Error("signedOut");
  if (responses.some((response) => !response.ok))
    throw new Error("unavailable");
  const [spaces, memberships, invitations] = await Promise.all(
    responses.map((response) => response.json())
  );
  return { spaces, memberships, invitations };
}

export function RealDashboardPage() {
  const t = useTranslations("RealDashboard");
  const dash = useTranslations("Dashboard");
  const notices = useTranslations("Notifications");
  const nav = useTranslations("AppNav");
  const format = useFormatter();
  const locale = useLocale();
  const { mode, notifications, attentionCount } = useNotifications();
  const unreadMessages = useUnreadMessages();

  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const signedOut = error === "signedOut" || mode === "signedOut";

  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setSummary(await readFamilySummary());
      setError("");
    } catch (failure) {
      setError(failure.message === "signedOut" ? "signedOut" : "unavailable");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const onFocus = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  const spaces = summary?.spaces || [];
  const firstSpace = spaces[0];
  const invitation = summary?.invitations[0];
  const approved = summary?.memberships.find(
    (item) => item.status === "APPROVED"
  );
  const waiting =
    summary?.memberships.filter((item) => item.status === "PENDING").length ||
    0;
  const actionable =
    mode === "real"
      ? notifications.filter(
          (item) =>
            item.needsAction &&
            !["FAMILY_INVITATION", "JOIN_APPROVED"].includes(item.kind)
        )
      : [];
  const recent = mode === "real" ? notifications.slice(0, 3) : [];

  const steps = [];
  if (invitation)
    steps.push({
      key: "invitation",
      icon: KeyRound,
      href: "/family-tree?action=join",
      title: t("invitationTitle"),
      detail: t("invitationDetail"),
      action: t("joinWithCode"),
      space: invitation.space,
    });
  if (approved)
    steps.push({
      key: "approved",
      icon: ShieldCheck,
      href: "/family-tree",
      title: t("approvedTitle"),
      detail: t("approvedDetail"),
      action: t("activateAccess"),
      space: approved.space,
    });
  for (const item of actionable.slice(0, 2))
    steps.push({
      key: item.id,
      icon: Bell,
      href: notificationHref(item),
      title: notices(`kinds.${item.kind}.title`),
      detail: notices(`kinds.${item.kind}.description`),
      action: t("reviewRequest"),
      space: item.space,
    });
  if (!steps.length && summary && !spaces.length)
    steps.push({
      key: "start",
      icon: Network,
      href: "/family-tree",
      title: t("startTitle"),
      detail: t("startDetail"),
      action: t("startAction"),
    });
  if (!steps.length && firstSpace) {
    const role = summary.memberships.find(
      (item) => item.spaceId === firstSpace.id && item.status === "ACTIVE"
    )?.role;
    if (["OWNER", "ADMIN"].includes(role))
      steps.push({
        key: "invite",
        icon: UsersRound,
        href: `/family-tree?space=${encodeURIComponent(firstSpace.id)}&view=access&action=invite`,
        title: t("inviteTitle"),
        detail: t("inviteDetail"),
        action: t("inviteAction"),
        space: firstSpace,
      });
    steps.push({
      key: "add",
      icon: Network,
      href: `/family-tree?space=${encodeURIComponent(firstSpace.id)}&action=add`,
      title: t("addTitle"),
      detail: t("addDetail"),
      action: t("addAction"),
      space: firstSpace,
    });
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-7 pb-10">
      {/* ZONE 1: Calm Header + Live Ambient Pulse */}
      <header className="space-y-4 border-b border-border/80 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <p className="text-timestamp font-medium text-muted-foreground">
              {todayLabel}
            </p>
            <h1 className="text-page font-semibold tracking-tight">
              {t("title")}
            </h1>
            <p className="max-w-xl text-body text-muted-foreground">
              {t("description")}
            </p>
          </div>

          <Button asChild size="sm" variant="outline" className="min-h-10 rounded-xl">
            <Link href="/messages">
              <MessagesSquare aria-hidden="true" className="size-4" />
              {nav("messages")}
              {unreadMessages > 0 && (
                <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-timestamp font-semibold text-primary-foreground">
                  {format.number(unreadMessages)}
                </span>
              )}
            </Link>
          </Button>
        </div>

        {summary && !signedOut && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-surface px-4 py-3 text-caption">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${
                  attentionCount > 0 ? "bg-brand-accent" : "bg-success"
                }`}
              />
              <span>
                {attentionCount > 0
                  ? t("livePulseAttention", {
                      count: format.number(attentionCount),
                    })
                  : dash("pulse.allCalm")}
              </span>
            </div>
            <Link
              href={attentionCount > 0 ? "/notifications" : "/family-tree"}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {attentionCount > 0 ? t("viewAll") : nav("familyTree")}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        )}
      </header>

      {(error || signedOut) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive bg-card p-4"
        >
          <p className="text-caption text-destructive">
            {t(signedOut ? "signedOut" : error)}
          </p>
          {signedOut ? (
            <Button asChild size="sm">
              <Link href="/login">{t("signIn")}</Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              {t("retry")}
            </Button>
          )}
        </div>
      )}

      {!summary && !error && (
        <div role="status" aria-label={t("loading")} className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="rounded-2xl border bg-card p-6 space-y-3">
              <Skeleton className="size-11 rounded-xl" />
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-full max-w-md" />
              <Skeleton className="h-9 w-36 rounded-lg" />
            </div>
            <div className="rounded-2xl border bg-card p-6 space-y-3">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-6 space-y-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      )}

      {/* ZONE 2: Live Family Spaces & Next Steps */}
      {summary && !signedOut && (
        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <Card className="rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(38,33,42,0.03)]">
              <CardContent className="space-y-5 p-6">
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Network aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <p className="text-timestamp font-medium text-brand-accent-foreground">
                    {t("familyEyebrow")}
                  </p>
                  <h2
                    lang={firstSpace?.lang}
                    className="mt-1 text-section font-semibold"
                  >
                    {firstSpace?.name || t("noFamilyTitle")}
                  </h2>
                  <p className="mt-1.5 max-w-xl text-caption text-muted-foreground">
                    {t(
                      firstSpace ? "familyDescription" : "noFamilyDescription"
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild>
                    <Link
                      href={
                        firstSpace
                          ? `/family-tree?space=${encodeURIComponent(firstSpace.id)}`
                          : "/family-tree"
                      }
                    >
                      {t(firstSpace ? "openTree" : "startAction")}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </Button>
                  {waiting > 0 && (
                    <p className="text-caption text-muted-foreground">
                      {t("waitingApproval", { count: format.number(waiting) })}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <section
              aria-labelledby="real-dashboard-spaces"
              className="rounded-2xl border bg-card p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="real-dashboard-spaces"
                  className="text-card-heading font-semibold"
                >
                  {t("yourSpaces")}
                </h2>
                <span className="text-caption text-muted-foreground">
                  {format.number(spaces.length)}
                </span>
              </div>
              {spaces.length ? (
                <ul className="mt-3 divide-y divide-border/70">
                  {spaces.map((space) => (
                    <li key={space.id}>
                      <Link
                        href={`/family-tree?space=${encodeURIComponent(space.id)}`}
                        className="group flex min-h-14 items-center justify-between gap-3 rounded-md py-2.5 focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span
                          lang={space.lang}
                          className="min-w-0 font-medium group-hover:text-primary"
                        >
                          {space.name}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-1"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-caption text-muted-foreground">
                  {t("noSpaces")}
                </p>
              )}
            </section>

            <section
              aria-labelledby="real-dashboard-updates"
              className="rounded-2xl border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="real-dashboard-updates"
                  className="text-card-heading font-semibold"
                >
                  {t("recentUpdates")}
                </h2>
                <Button asChild variant="link" size="sm">
                  <Link href="/notifications">{t("viewAll")}</Link>
                </Button>
              </div>
              {recent.length ? (
                <ul className="mt-3 divide-y divide-border/70">
                  {recent.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={notificationHref(item)}
                        className="group flex min-h-14 items-start gap-3 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <Bell
                          aria-hidden="true"
                          className="mt-1 size-4 shrink-0 text-primary"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-nav font-medium group-hover:text-primary">
                            {notices(`kinds.${item.kind}.title`)}
                          </span>
                          <span
                            lang={item.space.lang}
                            className="mt-0.5 block text-caption text-muted-foreground"
                          >
                            {item.space.name}
                          </span>
                        </span>
                        {!item.read && (
                          <span
                            className="mt-2 size-2 shrink-0 rounded-full bg-primary"
                            aria-label={t("unread")}
                          />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-caption text-muted-foreground">
                  {t(
                    mode === "loading"
                      ? "loadingUpdates"
                      : mode === "error"
                        ? "updatesUnavailable"
                        : "noUpdates"
                  )}
                </p>
              )}
            </section>
          </div>

          <aside
            aria-labelledby="real-dashboard-next"
            className="lg:sticky lg:top-20"
          >
            <div className="rounded-2xl border bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="real-dashboard-next"
                  className="text-card-heading font-semibold"
                >
                  {t("nextSteps")}
                </h2>
                {mode === "real" && attentionCount > 0 && (
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-timestamp font-semibold text-primary">
                    {format.number(attentionCount)}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-caption text-muted-foreground">
                {t("nextStepsDescription")}
              </p>
              <div className="mt-4 space-y-3">
                {steps.slice(0, 3).map((step) => (
                  <div
                    key={step.key}
                    className="rounded-xl border border-border/75 bg-secondary-surface/65 p-4"
                  >
                    <step.icon
                      aria-hidden="true"
                      className="size-4 text-primary"
                    />
                    <h3 className="mt-2.5 text-nav font-semibold">
                      {step.title}
                    </h3>
                    {step.space && (
                      <p
                        lang={step.space.lang}
                        className="mt-0.5 text-caption font-medium"
                      >
                        {step.space.name}
                      </p>
                    )}
                    <p className="mt-1 text-caption text-muted-foreground">
                      {step.detail}
                    </p>
                    <Button
                      asChild
                      variant="link"
                      size="sm"
                      className="mt-2 h-auto min-h-10 px-0"
                    >
                      <Link href={step.href}>
                        {step.action}
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
              {refreshing && (
                <p
                  role="status"
                  className="mt-3 text-timestamp text-muted-foreground"
                >
                  {t("refreshing")}
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ZONE 3: Quiet Safety & Legacy Trust Strip */}
      <footer className="grid gap-3 border-t border-border/70 pt-5 sm:grid-cols-2">
        <Link
          href="/emergency-bridge"
          className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border/75 bg-surface px-4 py-3 transition-colors hover:border-primary/35 hover:bg-primary-soft/25"
        >
          <div className="flex min-w-0 items-center gap-3">
            <QrCode aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-caption font-semibold text-foreground">
                {dash("trustStrip.bridgeTitle")}
              </p>
              <p className="truncate text-timestamp text-muted-foreground">
                {dash("trustStrip.bridgeSubtitle")}
              </p>
            </div>
          </div>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </Link>

        <Link
          href="/memorial"
          className="group flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border/75 bg-surface px-4 py-3 transition-colors hover:border-brand-accent/45 hover:bg-brand-accent-soft/40"
        >
          <div className="flex min-w-0 items-center gap-3">
            <ShieldCheck
              aria-hidden="true"
              className="size-4 shrink-0 text-brand-accent-foreground"
            />
            <div className="min-w-0">
              <p className="text-caption font-semibold text-foreground">
                {dash("trustStrip.legacyTitle")}
              </p>
              <p className="truncate text-timestamp text-muted-foreground">
                {dash("trustStrip.legacySubtitle")}
              </p>
            </div>
          </div>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-accent-foreground"
          />
        </Link>
      </footer>
    </main>
  );
}
