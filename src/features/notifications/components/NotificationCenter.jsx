"use client";

import { useState } from "react";
import { Bell, BellOff, Check, CheckCheck, CircleAlert, Network, PhoneCall, RefreshCw, ShieldCheck, UserRoundPlus, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { useNotifications } from "@/features/notifications/context/NotificationContext";
import { notificationHref } from "@/features/notifications/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const FILTERS = ["all", "needsAction", "unread"];
const KIND_ICON = {
  FAMILY_INVITATION: UserRoundPlus,
  INVITATION_REVOKED: UserRoundPlus,
  INVITATION_ACCEPTED: CheckCheck,
  INVITATION_DECLINED: UserRoundPlus,
  JOIN_REQUEST: UserRoundPlus,
  JOIN_APPROVED: CheckCheck,
  JOIN_DECLINED: UserRoundPlus,
  MEMBERSHIP_REVOKED: ShieldCheck,
  CLAIM_REQUEST: ShieldCheck,
  CLAIM_CONFIRMED: CheckCheck,
  CLAIM_DECLINED: ShieldCheck,
  RELATIONSHIP_PROPOSAL: Network,
  RELATIONSHIP_CONFIRMED: Network,
  RELATIONSHIP_DECLINED: Network,
  OWNERSHIP_TRANSFERRED: ShieldCheck,
  VAULT_ROLE_ASSIGNED: ShieldCheck,
  VAULT_ROLE_DECLINED: ShieldCheck,
  VAULT_PASSING_REPORTED: CircleAlert,
  VAULT_RELEASED: ShieldCheck,
  EMERGENCY_ALERT_CREATED: CircleAlert,
  EMERGENCY_BRIDGE_ALERT: CircleAlert,
  ROOM_CALL_STARTED: PhoneCall,
};
const ACTION_KEY = {
  FAMILY_INVITATION: "viewInvitation",
  JOIN_REQUEST: "reviewJoinRequest",
  JOIN_APPROVED: "activateAccess",
  CLAIM_REQUEST: "reviewClaim",
  RELATIONSHIP_PROPOSAL: "reviewRelationship",
  OWNERSHIP_TRANSFERRED: "openFamilyTree",
  VAULT_ROLE_ASSIGNED: "openBeneficiaryAccess",
  VAULT_ROLE_DECLINED: "openBeneficiaryAccess",
  VAULT_PASSING_REPORTED: "openBeneficiaryAccess",
  VAULT_RELEASED: "openBeneficiaryAccess",
  EMERGENCY_ALERT_CREATED: "openEmergency",
  EMERGENCY_BRIDGE_ALERT: "openEmergencyBridge",
  ROOM_CALL_STARTED: "openMessages",
};

function NotificationCard({ item, onNavigate }) {
  const t = useTranslations("Notifications");
  const format = useFormatter();
  const router = useRouter();
  const { busy, markAsRead, refresh } = useNotifications();
  const [responding, setResponding] = useState(false);
  const Icon = item.kind ? KIND_ICON[item.kind] || Bell : item.important ? CircleAlert : Bell;
  const title = item.kind ? t(`kinds.${item.kind}.title`) : t(`items.${item.key}.title`);
  const description = item.kind ? t(`kinds.${item.kind}.description`) : t(`items.${item.key}.description`);
  const expired = item.actionRequired && !item.resolvedAt && item.expiresAt && new Date(item.expiresAt) <= new Date();
  const actionKey = item.needsAction
    ? ACTION_KEY[item.kind]
    : ["VAULT_ROLE_ASSIGNED", "VAULT_ROLE_DECLINED", "VAULT_PASSING_REPORTED", "VAULT_RELEASED", "EMERGENCY_ALERT_CREATED", "EMERGENCY_BRIDGE_ALERT", "ROOM_CALL_STARTED"].includes(item.kind)
      ? ACTION_KEY[item.kind]
      : null;
  const canRespondInvite = item.kind === "FAMILY_INVITATION" && item.needsAction && Boolean(item.subjectId);

  async function respondInvite(decision) {
    if (responding || !item.subjectId) return;
    setResponding(true);
    try {
      const response = await fetch(`/api/family-invitations/${encodeURIComponent(item.subjectId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(t("notificationUpdateFailed"));
        return;
      }
      await refresh();
      if (decision === "ACCEPT") {
        toast.success(t("invitationAccepted"));
        onNavigate?.();
        router.push(`/family-tree?space=${encodeURIComponent(data?.spaceId || item.space?.id || "")}`);
      } else {
        toast.success(t("invitationDeclined"));
      }
    } catch {
      toast.error(t("notificationUpdateFailed"));
    } finally {
      setResponding(false);
    }
  }

  return <article className={`rounded-xl border bg-card p-4 sm:p-5 ${item.important && item.needsAction ? "border-emergency bg-emergency-soft" : !item.read ? "border-primary/50" : "border-border"}`}>
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.important && item.needsAction ? "bg-emergency-soft text-emergency" : "bg-primary-soft text-primary"}`}><Icon className="size-5" /></span>
      <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><h3 className="text-nav font-semibold">{title}</h3>{!item.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />}</div>
        {!item.read && <span className="sr-only">{t("unread")}</span>}
        <p className="mt-1 text-caption text-muted-foreground">{description}</p>
        {item.space && <p className="mt-2 text-timestamp text-muted-foreground"><span lang={item.space.lang} className="font-medium text-foreground">{item.space.name}</span><span aria-hidden="true"> · </span><time dateTime={item.createdAt}>{format.dateTime(new Date(item.createdAt), "short")}</time></p>}
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t pt-3">
      {item.needsAction ? <Badge variant="secondary" className="font-medium">{t("pending")}</Badge>
        : expired ? <Badge variant="outline">{t("expired")}</Badge>
          : item.actionRequired ? <Badge variant="outline">{t("resolved")}</Badge> : null}
      {canRespondInvite ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" disabled={responding} onClick={() => void respondInvite("ACCEPT")}>
            <Check aria-hidden="true" className="size-4" />
            {t("acceptInvitation")}
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={responding} onClick={() => void respondInvite("DECLINE")}>
            <X aria-hidden="true" className="size-4" />
            {t("declineInvitation")}
          </Button>
        </div>
      ) : (
        <Button asChild variant="link" size="sm" className="h-auto min-h-11 px-0"><Link href={notificationHref(item)} onClick={onNavigate}>{item.kind ? t(actionKey || "openFamilyTree") : t("openPreview")}</Link></Button>
      )}
      {!item.read && <Button type="button" variant="ghost" size="sm" className="ml-auto" disabled={busy || responding} onClick={() => void markAsRead(item.id)}>{t("markRead")}</Button>}
    </div>
  </article>;
}

function NotificationFeed({ filter, onNavigate, compact = false }) {
  const t = useTranslations("Notifications");
  const { notifications, mode, hasMore, loadingMore, loadMore } = useNotifications();
  const filtered = notifications.filter((item) => filter === "needsAction" ? item.needsAction : filter === "unread" ? !item.read : true);
  const visible = compact ? filtered.slice(0, 6) : filtered;
  if (!visible.length) return <div role="status" className="rounded-xl border bg-card p-8 text-center"><BellOff aria-hidden="true" className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 text-nav font-semibold">{t("emptyTitle")}</h3><p className="mt-1 text-caption text-muted-foreground">{t(filter === "all" ? "emptyAll" : "noResults")}</p></div>;

  const sections = [
    { key: "needsAction", items: visible.filter((item) => item.needsAction) },
    { key: "recentUpdates", items: visible.filter((item) => !item.needsAction) },
  ];
  return <div className="space-y-6">
    {sections.filter((section) => section.items.length).map((section) => <section key={section.key} aria-label={t(section.key)}><h2 className="mb-3 text-caption font-semibold text-muted-foreground">{t(section.key)}</h2><div className="space-y-3">{section.items.map((item) => <NotificationCard key={item.id} item={item} onNavigate={onNavigate} />)}</div></section>)}
    {!compact && mode === "real" && hasMore && <Button type="button" variant="outline" className="w-full" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? t("loading") : t("loadMore")}</Button>}
  </div>;
}

function NotificationControls({ filter, setFilter }) {
  const t = useTranslations("Notifications");
  const format = useFormatter();
  const { unreadCount, busy, markAllAsRead } = useNotifications();
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-caption text-muted-foreground">{t("unreadCount", { count: format.number(unreadCount) })}</p><Button type="button" variant="ghost" size="sm" disabled={unreadCount === 0 || busy} onClick={() => void markAllAsRead()}>{t("markAll")}</Button></div>
    <div role="group" aria-label={t("filterLabel")} className="flex flex-wrap gap-2">{FILTERS.map((key) => <Button key={key} type="button" size="sm" variant={filter === key ? "secondary" : "outline"} aria-pressed={filter === key} onClick={() => setFilter(key)}>{t(key)}</Button>)}</div>
  </div>;
}

function NotificationState() {
  const t = useTranslations("Notifications");
  const { mode, error, refresh } = useNotifications();
  if (mode === "loading") return <p role="status" className="rounded-xl border bg-card p-6 text-caption text-muted-foreground">{t("loading")}</p>;
  if (mode === "signedOut") return <div className="rounded-xl border bg-card p-6"><p className="text-nav font-semibold">{t("signedOutTitle")}</p><p className="mt-1 text-caption text-muted-foreground">{t("signedOutDescription")}</p><Button asChild className="mt-4"><Link href="/login">{t("signIn")}</Link></Button></div>;
  if (mode === "error") return <div role="alert" className="rounded-xl border bg-card p-6"><p className="text-caption text-destructive">{t("notificationUnavailable")}</p><Button type="button" variant="outline" className="mt-4" onClick={() => void refresh()}><RefreshCw aria-hidden="true" className="size-4" />{t("retry")}</Button></div>;
  if (error) return <p role="alert" className="rounded-lg border border-destructive bg-card p-3 text-caption text-destructive">{t(error)}</p>;
  return null;
}

export function NotificationPanel() {
  const t = useTranslations("Notifications");
  const shell = useTranslations("Shell");
  const format = useFormatter();
  const { unreadCount, mode } = useNotifications();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  return <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button type="button" variant="ghost" size="icon" className="relative shrink-0" aria-label={shell("unreadNotifications", { count: format.number(unreadCount) })}><Bell aria-hidden="true" className="size-5" />{unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-semibold text-primary-foreground">{unreadCount > 99 ? `${format.number(99)}+` : format.number(unreadCount)}</span>}</Button></SheetTrigger>
    <SheetContent side="right" className="w-[min(28rem,100vw)] gap-0 overflow-y-auto p-0 sm:max-w-md"><SheetHeader className="pr-12"><SheetTitle>{t("title")}</SheetTitle><SheetDescription>{t("realDescription")}</SheetDescription></SheetHeader><div className="space-y-5 px-4 pb-8">
      <NotificationState />
      {mode === "real" && <><NotificationControls filter={filter} setFilter={setFilter} /><NotificationFeed filter={filter} onNavigate={() => setOpen(false)} compact /><p className="text-caption text-muted-foreground">{t("readNote")}</p><Button asChild variant="outline" className="w-full"><Link href="/notifications" onClick={() => setOpen(false)}>{t("viewAll")}</Link></Button></>}
    </div></SheetContent></Sheet>;
}

export function NotificationHistory() {
  const t = useTranslations("Notifications");
  const format = useFormatter();
  const { mode, unreadCount, attentionCount } = useNotifications();
  const [filter, setFilter] = useState("all");
  return <main id="main-content" className="mx-auto max-w-5xl space-y-6 p-4 pb-12 md:p-6 lg:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7"><div className="max-w-2xl"><p className="text-caption font-semibold text-brand-accent-foreground">FamilyTree</p><h1 className="mt-1 text-page font-bold">{t("title")}</h1><p className="mt-2 text-body text-muted-foreground">{t("realDescription")}</p></div><Badge variant="outline" className="shrink-0">{t(mode === "real" ? "privateLabel" : "statusLabel")}</Badge></header>
    {mode === "real" && <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border bg-card p-4"><p className="text-caption text-muted-foreground">{t("needsAction")}</p><p className="mt-1 text-section font-semibold">{format.number(attentionCount)}</p></div><div className="rounded-xl border bg-card p-4"><p className="text-caption text-muted-foreground">{t("unread")}</p><p className="mt-1 text-section font-semibold">{format.number(unreadCount)}</p></div></div>}
    <NotificationState />
    {mode === "real" && <div className="space-y-6"><NotificationControls filter={filter} setFilter={setFilter} /><NotificationFeed filter={filter} /><p className="text-caption text-muted-foreground">{t("readNote")}</p></div>}
  </main>;
}
