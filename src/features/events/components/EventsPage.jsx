"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  ListFilter,
  LockKeyhole,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EventCard } from "@/features/events/components/EventCard";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { EventWorkspace } from "@/features/events/components/EventWorkspace";
import { EventsCalendarPanel } from "@/features/events/components/EventsCalendarPanel";
import { EventsCelebrationsStrip } from "@/features/events/components/EventsCelebrationsStrip";
import { useEventsWorkspace } from "@/features/events/hooks/useEventsWorkspace";
import { isEventManager } from "@/features/events/domain/visibility";
import {
  EVENT_CATEGORIES,
  formatLocalizedNumber,
  getDefaultCover,
} from "@/features/events/utils/events";

export function EventsPage() {
  const t = useTranslations("Events");
  const ws = useEventsWorkspace();

  if (ws.sessionPending || ws.effectiveLoading) {
    return (
      <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-4 pb-8">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (!ws.sessionUserId) {
    return (
      <main id="main-content" className="min-w-0 py-6">
        <Card className="mx-auto max-w-xl rounded-2xl border border-border bg-surface shadow-xs">
          <CardContent className="space-y-5 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <LockKeyhole aria-hidden="true" className="size-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">
                {t("signInTitle")}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("signInDesc")}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button asChild className="gap-1.5 rounded-xl">
                <Link href="/login">
                  {t("signInBtn")}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/register">{t("registerBtn")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (ws.selectedEvent) {
    return (
      <>
        <EventWorkspace
          event={ws.selectedEvent}
          members={ws.members}
          locale={ws.locale}
          currentUserId={ws.effectiveUserId}
          currentUserName={ws.sessionUserName}
          onClose={() => ws.setSelectedId(null)}
          onEdit={ws.openEditDialog}
          onChange={ws.changeEvent}
          onPatch={ws.patchEvent}
          onCancel={ws.confirmCancelEvent}
        />
        <EventFormDialog
          key={`${ws.editingEvent?.id || "new"}-${ws.formOpen ? "open" : "closed"}`}
          event={ws.editingEvent}
          initialDraft={ws.draftEvent}
          members={ws.members}
          currentUserId={ws.effectiveUserId}
          open={ws.formOpen}
          onOpenChange={ws.setFormOpen}
          onSave={ws.saveEvent}
        />
      </>
    );
  }

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t("title")}
          </h1>
          <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => ws.openCreateDialog(null)}
          className="h-9 gap-1.5 rounded-xl px-4 text-xs"
        >
          <CalendarPlus aria-hidden="true" className="size-4" />
          {t("createEvent")}
        </Button>
      </div>

      {ws.featured && (
        <section className="grid overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.95fr)]">
          <div className="flex flex-col justify-between gap-4 bg-primary-soft/45 p-5 sm:p-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-primary">
                <Sparkles aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
                {t("featuredEvent")}
              </span>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {ws.featured.name}
              </h2>
              {ws.featured.description && (
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {ws.featured.description}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
                  {new Intl.DateTimeFormat(ws.intlLocale, {
                    dateStyle: "full",
                  }).format(new Date(ws.featured.start))}
                </span>
                {ws.featured.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
                    {ws.featured.location}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-baseline gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-1.5 shadow-2xs">
                <strong className="text-lg font-bold tabular-nums text-primary">
                  {formatLocalizedNumber(ws.featuredDaysLeft, ws.locale)}
                </strong>
                {" "}
                <span className="text-xs font-medium text-muted-foreground">
                  {ws.featuredDaysLeft === 1 ? t("dayToGo") : t("daysToGo")}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => ws.setSelectedId(ws.featured.id)}
                className="h-9 gap-1.5 rounded-xl px-4 text-xs"
              >
                {t("viewEvent")}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="relative min-h-48 bg-secondary-surface md:min-h-full">
            <Image
              src={ws.featured.cover || getDefaultCover(ws.featured.category)}
              alt={ws.featured.name}
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
              unoptimized={Boolean(ws.featured.cover?.startsWith("data:"))}
            />
          </div>
        </section>
      )}

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_19.5rem]">
        <div className="min-w-0 space-y-5">
          <EventsCalendarPanel
            events={ws.events}
            now={ws.now}
            locale={ws.locale}
            intlLocale={ws.intlLocale}
            view={ws.view}
            onViewChange={ws.setView}
            month={ws.month}
            weekStart={ws.weekStart}
            onStepCalendar={ws.stepCalendar}
            onGoToToday={ws.goToToday}
            onSelectEvent={ws.setSelectedId}
          />

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {["upcoming", "mine", "past"].map((key) => (
                  <Button
                    key={key}
                    type="button"
                    size="sm"
                    variant={ws.section === key ? "default" : "outline"}
                    aria-pressed={ws.section === key}
                    onClick={() => ws.setSection(key)}
                    className="h-8 rounded-full px-3.5 text-xs"
                  >
                    {t(`sections.${key}`)}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="relative">
                  <span className="sr-only">{t("searchEvents")}</span>
                  <Search
                    aria-hidden="true"
                    className="absolute left-3 top-2.5 size-3.5 text-muted-foreground"
                  />
                  <Input
                    value={ws.query}
                    onChange={(e) => ws.setQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="h-8 w-44 rounded-full bg-surface pl-8 text-xs"
                  />
                </label>
                <Select value={ws.category} onValueChange={ws.setCategory}>
                  <SelectTrigger className="h-8 w-44 rounded-full bg-surface text-xs">
                    <ListFilter aria-hidden="true" className="size-3.5 shrink-0" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("allCategories")}</SelectItem>
                    {EVENT_CATEGORIES.map((key) => (
                      <SelectItem key={key} value={key}>
                        {t(`categories.${key}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {ws.filtered.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {ws.filtered.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    members={ws.members}
                    locale={ws.locale}
                    onOpen={() => ws.setSelectedId(event.id)}
                    onEdit={ws.openEditDialog}
                    onDuplicate={ws.duplicateEvent}
                    onRequestCancel={(ev) => ws.setPendingCancelEvent(ev)}
                    canManage={isEventManager(event, ws.effectiveUserId)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
                <CalendarDays className="mx-auto size-8 text-muted-foreground/70" />
                <p className="mt-2.5 text-sm font-semibold text-foreground">
                  {t("noEvents")}
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => ws.openCreateDialog(null)}
                  className="mt-4 gap-1.5 rounded-xl text-xs"
                >
                  <CalendarPlus className="size-4" />
                  {t("createEvent")}
                </Button>
              </div>
            )}
          </section>
        </div>

        <EventsCelebrationsStrip
          realCelebrations={ws.realCelebrations}
          onCreateFromCelebration={ws.handleCelebrationCreate}
          onSendWish={ws.sendWish}
        />
      </div>

      <EventFormDialog
        key={`${ws.editingEvent?.id || ws.draftEvent?.name || "new"}-${ws.formOpen ? "open" : "closed"}`}
        event={ws.editingEvent}
        initialDraft={ws.draftEvent}
        members={ws.members}
        currentUserId={ws.effectiveUserId}
        open={ws.formOpen}
        onOpenChange={ws.setFormOpen}
        onSave={ws.saveEvent}
      />

      <AlertDialog
        open={Boolean(ws.pendingCancelEvent)}
        onOpenChange={(open) => {
          if (!open) ws.setPendingCancelEvent(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirm.desc", {
                name: ws.pendingCancelEvent?.name || "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                ws.pendingCancelEvent &&
                ws.confirmCancelEvent(ws.pendingCancelEvent.id)
              }
            >
              {t("cancelEvent")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
