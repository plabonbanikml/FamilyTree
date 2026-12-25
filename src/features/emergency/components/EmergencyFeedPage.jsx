"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  Car,
  Droplet,
  ListFilter,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFamilySpaceMembers } from "@/features/family-management/client";
import { EmergencyCard } from "@/features/emergency/components/EmergencyCard";
import { EmergencyFormDialog } from "@/features/emergency/components/EmergencyFormDialog";
import { EmergencyWorkspace } from "@/features/emergency/components/EmergencyWorkspace";
import { useEmergency } from "@/features/emergency/context/EmergencyContext";
import { canViewEmergency } from "@/features/emergency/utils/emergency";

const PRIORITY_ORDER = { critical: 0, urgent: 1, high: 2, normal: 3 };

const QUICK_CATEGORY_PILLS = [
  { key: "all", icon: ListFilter, color: "text-primary" },
  { key: "hospital", icon: Stethoscope, color: "text-destructive" },
  { key: "accident", icon: Car, color: "text-warning" },
  { key: "blood", icon: Droplet, color: "text-destructive" },
  { key: "medicine", icon: Pill, color: "text-primary" },
  { key: "transport", icon: Car, color: "text-primary" },
  { key: "manpower", icon: UsersRound, color: "text-success" },
];

export function EmergencyFeedPage() {
  const t = useTranslations("EmergencyFeed");
  const format = useFormatter();
  const { emergencies, currentUserId, loading, error, refresh } = useEmergency();
  const { spaces, sessionUserName, getMembersForSpace } =
    useFamilySpaceMembers();

  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("active");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const familyMembers = useMemo(() => {
    const map = new Map();
    for (const sp of spaces) {
      for (const m of getMembersForSpace(sp.id)) {
        if (!map.has(m.id)) map.set(m.id, m);
      }
    }
    return Array.from(map.values());
  }, [spaces, getMembersForSpace]);

  const selected = emergencies.find((item) => item.id === selectedId);
  const visible = emergencies.filter((item) =>
    canViewEmergency(item, currentUserId)
  );
  const active = visible
    .filter((item) => item.lifecycle === "active")
    .sort(
      (a, b) =>
        (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3) ||
        new Date(b.updatedAt) - new Date(a.updatedAt)
    );
  const responsibilities = visible.filter(
    (item) =>
      item.lifecycle === "active" &&
      ((item.slots || []).some((slot) =>
        (slot.volunteers || []).some((v) => v.userId === currentUserId)
      ) ||
        (item.tasks || []).some((task) => task.volunteerId === currentUserId))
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
            [item.title, item.description, item.location]
              .filter(Boolean)
              .some((value) =>
                value
                  .toLocaleLowerCase()
                  .includes(query.trim().toLocaleLowerCase())
              ))
      ),
    [view, history, responsibilities, active, category, query]
  );

  const myDuties = responsibilities
    .flatMap((item) => [
      ...(item.slots || [])
        .filter(
          (slot) =>
            slot.status !== "cancelled" &&
            (slot.volunteers || []).some((v) => v.userId === currentUserId)
        )
        .map((slot) => ({
          id: slot.id,
          emergencyId: item.id,
          title: slot.title,
          when: slot.start,
          kind: "slot",
        })),
      ...(item.tasks || [])
        .filter(
          (task) => task.volunteerId === currentUserId && task.status !== "done"
        )
        .map((task) => ({
          id: task.id,
          emergencyId: item.id,
          title: task.title,
          when: item.updatedAt,
          kind: "task",
        })),
    ])
    .sort((a, b) => new Date(a.when) - new Date(b.when));

  async function patchCard(alertId, payload, successKey = null) {
    try {
      const res = await fetch(
        `/api/emergencies/${encodeURIComponent(alertId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await refresh();
      if (successKey) toast.success(t(successKey));
    } catch {
      toast.error(t("actionError"));
    }
  }

  if (selected) {
    return (
      <EmergencyWorkspace
        emergency={selected}
        currentUserId={currentUserId}
        members={familyMembers}
        onRefresh={refresh}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-6xl space-y-4 pb-10">
      <h1 className="sr-only">{t("title")}</h1>

      {/* Filter & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <EmergencyFormDialog
          members={familyMembers}
          currentUserName={sessionUserName}
          onCreated={refresh}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={refresh}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("retry")}
          </Button>
        </div>
      )}

      {/* Main Split */}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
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
            {loading && emergencies.length === 0 ? (
              <div className="space-y-4">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-2xl border border-border bg-card"
                  />
                ))}
              </div>
            ) : shown.length ? (
              shown.map((item) => (
                <EmergencyCard
                  key={item.id}
                  emergency={item}
                  currentUserId={currentUserId}
                  onOpen={() => setSelectedId(item.id)}
                  onResolve={() => setSelectedId(item.id)}
                  onCancel={(id) =>
                    patchCard(id, { action: "cancel" }, "cancelledLocal")
                  }
                  onBoostUrgency={(id, delta) =>
                    patchCard(id, { action: "boostUrgency", delta })
                  }
                />
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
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

        {/* Right Rail */}
        <aside className="space-y-4 xl:sticky xl:top-20">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs">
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
                    <span className="block truncate text-caption font-semibold text-foreground">
                      {duty.title}
                    </span>
                    <span className="mt-0.5 block text-timestamp text-muted-foreground">
                      {format.dateTime(new Date(duty.when), "short")} ·{" "}
                      {t(`kind.${duty.kind}`)}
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

          <section className="rounded-2xl border border-border bg-card p-4 shadow-xs">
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
    </main>
  );
}
