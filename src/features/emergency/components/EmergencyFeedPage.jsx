"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  CalendarClock,
  Car,
  Droplet,
  ListFilter,
  Pill,
  Search,
  Siren,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmergencyCard } from "@/features/emergency/components/EmergencyCard";
import { EmergencyFormDialog } from "@/features/emergency/components/EmergencyFormDialog";
import { EmergencyWorkspace } from "@/features/emergency/components/EmergencyWorkspace";
import { useEmergency } from "@/features/emergency/context/EmergencyContext";
import { EMERGENCY_MEMBERS } from "@/mocks/emergency";
import { canViewEmergency } from "@/features/emergency/utils/emergency";

const PRIORITY_ORDER = { critical: 0, urgent: 1, high: 2, normal: 3 };

const QUICK_CATEGORY_PILLS = [
  { key: "all", icon: ListFilter, color: "text-primary" },
  { key: "hospital", icon: Stethoscope, color: "text-red-600" },
  { key: "accident", icon: Car, color: "text-amber-600" },
  { key: "blood", icon: Droplet, color: "text-rose-600" },
  { key: "medicine", icon: Pill, color: "text-sky-600" },
  { key: "transport", icon: Car, color: "text-indigo-600" },
  { key: "manpower", icon: UsersRound, color: "text-emerald-600" },
];

export function EmergencyFeedPage() {
  const t = useTranslations("EmergencyFeed");
  const locale = useLocale();
  const { emergencies, setEmergencies, currentMemberId, setCurrentMemberId } =
    useEmergency();
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [notice, setNotice] = useState("");

  const selected = emergencies.find((item) => item.id === selectedId);
  const visible = emergencies.filter((item) =>
    canViewEmergency(item, currentMemberId)
  );
  const active = visible
    .filter((item) => item.lifecycle === "active")
    .sort(
      (a, b) =>
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        new Date(b.updatedAt) - new Date(a.updatedAt)
    );
  const responsibilities = visible.filter(
    (item) =>
      item.lifecycle === "active" &&
      (item.slots.some((slot) =>
        slot.volunteers.some((person) => person.id === currentMemberId)
      ) ||
        item.tasks.some((task) =>
          task.volunteers.some((person) => person.id === currentMemberId)
        ))
  );
  const history = visible.filter((item) => item.lifecycle !== "active");

  const shown = useMemo(
    () =>
      (view === "history"
        ? history
        : view === "responsibilities"
          ? responsibilities
          : active
      ).filter(
        (item) =>
          (category === "all" || item.category === category) &&
          (!query.trim() ||
            [item.title, item.description, item.location].some((value) =>
              value
                .toLocaleLowerCase()
                .includes(query.trim().toLocaleLowerCase())
            ))
      ),
    [view, history, responsibilities, active, category, query]
  );

  const myDuties = responsibilities
    .flatMap((item) => [
      ...item.slots
        .filter(
          (slot) =>
            slot.status !== "cancelled" &&
            slot.volunteers.some(
              (person) =>
                person.id === currentMemberId &&
                person.status === "accepted" &&
                person.duty !== "completed"
            )
        )
        .map((slot) => ({
          id: slot.id,
          emergencyId: item.id,
          title: slot.title,
          when: slot.start,
          kind: "slot",
        })),
      ...item.tasks
        .filter(
          (task) =>
            task.volunteers.some(
              (person) =>
                person.id === currentMemberId && person.status === "accepted"
            ) && !["completed", "cancelled"].includes(task.status)
        )
        .map((task) => ({
          id: task.id,
          emergencyId: item.id,
          title: task.title,
          when: task.deadline,
          kind: "task",
        })),
    ])
    .sort((a, b) => new Date(a.when) - new Date(b.when));

  const fmt = (value) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));

  function save(emergency) {
    setEmergencies((items) =>
      items.some((item) => item.id === emergency.id)
        ? items.map((item) => (item.id === emergency.id ? emergency : item))
        : [emergency, ...items]
    );
    setNotice(t("savedLocal"));
  }

  function change(id, updater) {
    setEmergencies((items) =>
      items.map((item) => (item.id === id ? updater(item) : item))
    );
  }

  function finish(id, lifecycle, summary) {
    change(id, (item) => ({
      ...item,
      lifecycle,
      resolutionSummary:
        lifecycle === "resolved" ? summary : item.resolutionSummary,
      updatedAt: new Date().toISOString(),
      history: [
        {
          id: "history-" + Math.random().toString(36).slice(2, 8),
          action: lifecycle,
          note: summary,
          actorId: currentMemberId,
          time: new Date().toISOString(),
        },
        ...item.history,
      ],
    }));
    setSelectedId(null);
    setNotice(t(lifecycle === "resolved" ? "resolvedLocal" : "cancelledLocal"));
  }

  if (selected && !selectedId?.startsWith("edit:")) {
    return (
      <EmergencyWorkspace
        emergency={selected}
        emergencies={emergencies}
        memberId={currentMemberId}
        onChange={change}
        onBack={() => setSelectedId(null)}
        onFinish={finish}
      />
    );
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-6xl space-y-5 pb-10">
      {/* Cohesive Heirloom Emergency Header Card */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface px-5 py-4 shadow-2xs xl:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-500/12 text-red-600">
            <Siren aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="mt-0.5 max-w-xl text-caption text-muted-foreground">
              {t("metaDescription")}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Select value={currentMemberId} onValueChange={setCurrentMemberId}>
            <SelectTrigger
              className="h-9 w-44 rounded-xl bg-background text-xs"
              aria-label={t("demoRole")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EMERGENCY_MEMBERS.map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <EmergencyFormDialog memberId={currentMemberId} onSave={save} />
        </div>
      </header>

      {/* Icon-Rich Category Filter Pills Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_CATEGORY_PILLS.map(({ key, icon: Icon, color }) => {
          const isSelected = category === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-surface text-foreground hover:border-primary/40 hover:bg-primary-soft/30"
              }`}
            >
              <Icon
                aria-hidden="true"
                className={`size-3.5 ${isSelected ? "text-primary-foreground" : color}`}
              />
              {key === "all" ? t("allCategories") : t(`categories.${key}`)}
            </button>
          );
        })}
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-success-soft px-4 py-2.5 text-caption font-medium text-success"
        >
          {notice}
        </p>
      )}

      {/* Main Split: Feed Cards + Quiet Right Sidebar */}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <section className="min-w-0 space-y-4">
          {/* View Tabs + Compact Search */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5">
              {["active", "responsibilities", "history"].map((key) => (
                <Button
                  key={key}
                  type="button"
                  variant={view === key ? "secondary" : "ghost"}
                  size="sm"
                  className="h-8 rounded-lg text-caption"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                >
                  {t(`views.${key}`)}
                </Button>
              ))}
            </div>

            <label className="relative sm:w-64">
              <span className="sr-only">{t("search")}</span>
              <Search
                aria-hidden="true"
                className="absolute left-3 top-2.5 size-4 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-9 rounded-full bg-surface pl-9 text-caption"
              />
            </label>
          </div>

          <div className="space-y-4">
            {shown.length ? (
              shown.map((item) => (
                <EmergencyCard
                  key={item.id}
                  emergency={item}
                  memberId={currentMemberId}
                  onOpen={() => setSelectedId(item.id)}
                  onEdit={() => setSelectedId("edit:" + item.id)}
                  onCancel={() => finish(item.id, "cancelled", "")}
                  onResolve={() => setSelectedId(item.id)}
                />
              ))
            ) : (
              <div className="rounded-2xl border border-dashed bg-surface p-10 text-center">
                <AlertTriangle
                  aria-hidden="true"
                  className="mx-auto size-8 text-muted-foreground"
                />
                <p className="mt-3 text-nav text-muted-foreground">
                  {t("noEmergencies")}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Quiet Right Rail: My Responsibilities + Recent History */}
        <aside className="space-y-4 xl:sticky xl:top-20">
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-caption font-semibold text-foreground">
                  {t("myResponsibilities")}
                </h2>
                <p className="text-timestamp text-muted-foreground">
                  {t("rightNowAndSoon")}
                </p>
              </div>
              <CalendarClock aria-hidden="true" className="size-4 text-primary" />
            </div>
            {myDuties.length ? (
              <div className="mt-2.5 space-y-2">
                {myDuties.map((duty) => (
                  <button
                    key={duty.id}
                    type="button"
                    onClick={() => setSelectedId(duty.emergencyId)}
                    className="block w-full rounded-xl bg-secondary-surface/70 px-3 py-2 text-left transition-colors hover:bg-secondary-surface"
                  >
                    <span className="block truncate text-caption font-semibold text-foreground hover:text-primary">
                      {duty.title}
                    </span>
                    <span className="mt-0.5 block text-timestamp text-muted-foreground">
                      {fmt(duty.when)} · {t(`kind.${duty.kind}`)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-caption text-muted-foreground">
                {t("noResponsibilities")}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <h2 className="text-caption font-semibold text-foreground">
              {t("recentHistory")}
            </h2>
            {history.length ? (
              <div className="mt-2.5 space-y-2">
                {history.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="block w-full rounded-xl bg-secondary-surface/70 px-3 py-2 text-left transition-colors hover:bg-secondary-surface"
                  >
                    <span className="block truncate text-caption font-medium text-foreground">
                      {item.title}
                    </span>
                    <span className="text-timestamp text-muted-foreground">
                      {t(`lifecycle.${item.lifecycle}`)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-caption text-muted-foreground">
                {t("noHistory")}
              </p>
            )}
          </section>
        </aside>
      </div>

      {selectedId?.startsWith("edit:") && (
        <EmergencyFormDialog
          emergency={emergencies.find(
            (item) => item.id === selectedId.slice(5)
          )}
          memberId={currentMemberId}
          open
          onOpenChange={(open) => {
            if (!open) setSelectedId(null);
          }}
          onSave={(item) => {
            save(item);
            setSelectedId(null);
          }}
        >
          <span className="hidden" />
        </EmergencyFormDialog>
      )}
    </main>
  );
}
