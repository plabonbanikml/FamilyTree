"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertOctagon, AlertTriangle, CalendarClock, CheckCheck, Search, ShieldAlert, Siren, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmergencyCard } from "@/features/emergency/components/EmergencyCard";
import { EmergencyFormDialog } from "@/features/emergency/components/EmergencyFormDialog";
import { EmergencyWorkspace } from "@/features/emergency/components/EmergencyWorkspace";
import { useEmergency } from "@/features/emergency/context/EmergencyContext";
import { EMERGENCY_MEMBERS } from "@/mocks/emergency";
import { canViewEmergency } from "@/features/emergency/utils/emergency";

const PRIORITY_ORDER = { critical: 0, urgent: 1, high: 2, normal: 3 };

export function EmergencyFeedPage() {
  const t = useTranslations("EmergencyFeed");
  const locale = useLocale();
  const { emergencies, setEmergencies, currentMemberId, setCurrentMemberId } = useEmergency();
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [notice, setNotice] = useState("");
  const selected = emergencies.find((item) => item.id === selectedId);
  const visible = emergencies.filter((item) => canViewEmergency(item, currentMemberId));
  const active = visible.filter((item) => item.lifecycle === "active").sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || new Date(b.updatedAt) - new Date(a.updatedAt));
  const responsibilities = visible.filter((item) => item.lifecycle === "active" && (item.slots.some((slot) => slot.volunteers.some((person) => person.id === currentMemberId)) || item.tasks.some((task) => task.volunteers.some((person) => person.id === currentMemberId))));
  const history = visible.filter((item) => item.lifecycle !== "active");
  const shown = useMemo(() => (view === "history" ? history : view === "responsibilities" ? responsibilities : active).filter((item) =>
    (category === "all" || item.category === category) &&
    (priority === "all" || item.priority === priority) &&
    (status === "all" || item.lifecycle === status) &&
    (!query.trim() || [item.title, item.description, item.location].some((value) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  ), [view, history, responsibilities, active, category, priority, status, query]);
  const myDuties = responsibilities.flatMap((item) => [
    ...item.slots.filter((slot) => slot.status !== "cancelled" && slot.volunteers.some((person) => person.id === currentMemberId && person.status === "accepted" && person.duty !== "completed")).map((slot) => ({ id: slot.id, emergencyId: item.id, title: slot.title, when: slot.start, kind: "slot" })),
    ...item.tasks.filter((task) => task.volunteers.some((person) => person.id === currentMemberId && person.status === "accepted") && !["completed", "cancelled"].includes(task.status)).map((task) => ({ id: task.id, emergencyId: item.id, title: task.title, when: task.deadline, kind: "task" })),
  ]).sort((a, b) => new Date(a.when) - new Date(b.when));
  const fmt = (value) => new Intl.DateTimeFormat(locale, { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));

  function save(emergency) { setEmergencies((items) => items.some((item) => item.id === emergency.id) ? items.map((item) => item.id === emergency.id ? emergency : item) : [emergency, ...items]); setNotice(t("savedLocal")); }
  function change(id, updater) { setEmergencies((items) => items.map((item) => item.id === id ? updater(item) : item)); }
  function finish(id, lifecycle, summary) {
    change(id, (item) => ({ ...item, lifecycle, resolutionSummary: lifecycle === "resolved" ? summary : item.resolutionSummary, updatedAt: new Date().toISOString(), history: [{ id: "history-" + Math.random().toString(36).slice(2, 8), action: lifecycle, note: summary, actorId: currentMemberId, time: new Date().toISOString() }, ...item.history] }));
    setSelectedId(null); setNotice(t(lifecycle === "resolved" ? "resolvedLocal" : "cancelledLocal"));
  }
  function editFromCard(item) {
    setSelectedId("edit:" + item.id);
  }
  if (selected && !selectedId?.startsWith("edit:")) return <EmergencyWorkspace emergency={selected} emergencies={emergencies} memberId={currentMemberId} onChange={change} onBack={() => setSelectedId(null)} onFinish={finish} />;

  return <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-6 pb-8"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-caption font-semibold text-brand-accent-foreground">{t("eyebrow")}</p><h1 className="mt-1 flex items-center gap-2 text-page font-bold"><ShieldAlert aria-hidden="true" className="size-7 text-danger" />{t("title")}</h1><p className="mt-2 max-w-2xl text-body text-muted-foreground">{t("description")}</p></div><div className="flex flex-wrap items-center gap-2"><Select value={currentMemberId} onValueChange={setCurrentMemberId}><SelectTrigger className="w-48" aria-label={t("demoRole")}><SelectValue /></SelectTrigger><SelectContent>{EMERGENCY_MEMBERS.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}</SelectContent></Select><EmergencyFormDialog memberId={currentMemberId} onSave={save} /></div></header>
    <div className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3 text-danger"><Siren aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><p className="text-caption">{t("safetyBanner")}</p></div>{notice && <p role="status" className="rounded-lg bg-success-soft px-4 py-3 text-nav text-success">{notice}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><section className="flex items-center gap-3 rounded-xl border bg-card p-4"><span className="flex size-10 items-center justify-center rounded-lg bg-danger-soft text-danger"><AlertOctagon aria-hidden="true" /></span><div><p className="text-section font-bold">{active.filter((item) => ["critical", "urgent"].includes(item.priority)).length}</p><p className="text-caption text-muted-foreground">{t("urgentActive")}</p></div></section><section className="flex items-center gap-3 rounded-xl border bg-card p-4"><span className="flex size-10 items-center justify-center rounded-lg bg-warning-soft text-warning"><UsersRound aria-hidden="true" /></span><div><p className="text-section font-bold">{active.filter((item) => item.slots.some((slot) => slot.volunteers.filter((person) => person.status === "accepted").length < slot.capacity) || item.tasks.some((task) => task.status !== "completed")).length}</p><p className="text-caption text-muted-foreground">{t("supportNeededCases")}</p></div></section><section className="flex items-center gap-3 rounded-xl border bg-card p-4"><span className="flex size-10 items-center justify-center rounded-lg bg-success-soft text-success"><CheckCheck aria-hidden="true" /></span><div><p className="text-section font-bold">{myDuties.length}</p><p className="text-caption text-muted-foreground">{t("myOpenResponsibilities")}</p></div></section></div>
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]"><section className="min-w-0 space-y-4"><div className="flex gap-2 overflow-x-auto pb-1">{["active", "responsibilities", "history"].map((key) => <Button key={key} type="button" variant={view === key ? "default" : "outline"} size="sm" aria-pressed={view === key} onClick={() => setView(key)}>{t(`views.${key}`)}</Button>)}</div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><label className="relative sm:col-span-2"><span className="sr-only">{t("search")}</span><Search aria-hidden="true" className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" /></label><Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allCategories")}</SelectItem>{["hospital", "blood", "transport", "medicine", "financial", "missing", "manpower", "accident", "other"].map((key) => <SelectItem key={key} value={key}>{t(`categories.${key}`)}</SelectItem>)}</SelectContent></Select><Select value={priority} onValueChange={setPriority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allPriorities")}</SelectItem>{["critical", "urgent", "high", "normal"].map((key) => <SelectItem key={key} value={key}>{t(`priorities.${key}`)}</SelectItem>)}</SelectContent></Select><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allStatuses")}</SelectItem>{["active", "resolved", "cancelled"].map((key) => <SelectItem key={key} value={key}>{t(`lifecycle.${key}`)}</SelectItem>)}</SelectContent></Select></div><div className="space-y-3">{shown.length ? shown.map((item) => <EmergencyCard key={item.id} emergency={item} memberId={currentMemberId} onOpen={() => setSelectedId(item.id)} onEdit={() => editFromCard(item)} onCancel={() => finish(item.id, "cancelled", "")} onResolve={() => { setSelectedId(item.id); }} />) : <div className="rounded-xl border bg-card p-10 text-center"><AlertTriangle aria-hidden="true" className="mx-auto size-8 text-muted-foreground" /><p className="mt-3 text-nav">{t("noEmergencies")}</p></div>}</div></section><aside className="space-y-4"><section className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><div><h2 className="text-card-heading font-semibold">{t("myResponsibilities")}</h2><p className="mt-1 text-caption text-muted-foreground">{t("rightNowAndSoon")}</p></div><CalendarClock aria-hidden="true" className="size-5 text-primary" /></div>{myDuties.length ? <ul className="mt-3 divide-y">{myDuties.map((duty) => <li key={duty.id} className="py-3"><button type="button" onClick={() => setSelectedId(duty.emergencyId)} className="w-full text-left"><span className="block text-nav font-medium">{duty.title}</span><span className="mt-1 block text-caption text-muted-foreground">{fmt(duty.when)} · {t(`kinds.${duty.kind}`)}</span></button></li>)}</ul> : <p className="mt-4 text-caption text-muted-foreground">{t("noResponsibilities")}</p>}</section><section className="rounded-xl border bg-primary-soft p-4"><h2 className="flex items-center gap-2 text-nav font-semibold"><ShieldAlert aria-hidden="true" className="size-4 text-danger" />{t("demoNoticeTitle")}</h2><p className="mt-2 text-caption text-muted-foreground">{t("demoNotice")}</p></section><section className="rounded-xl border bg-card p-4"><h2 className="text-nav font-semibold">{t("recentHistory")}</h2>{history.slice(0, 3).map((item) => <button key={item.id} type="button" onClick={() => setSelectedId(item.id)} className="mt-3 block w-full text-left"><span className="block text-caption font-medium">{item.title}</span><span className="text-timestamp text-muted-foreground">{t(`lifecycle.${item.lifecycle}`)}</span></button>)}{!history.length && <p className="mt-2 text-caption text-muted-foreground">{t("noHistory")}</p>}</section></aside></div>
    {selectedId?.startsWith("edit:") && <EmergencyFormDialog emergency={emergencies.find((item) => item.id === selectedId.slice(5))} memberId={currentMemberId} open onOpenChange={(open) => { if (!open) setSelectedId(null); }} onSave={(item) => { save(item); setSelectedId(null); }}><span className="hidden" /></EmergencyFormDialog>}
  </main>;
}
