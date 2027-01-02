"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  MapPin,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatLocalizedNumber } from "@/features/events/utils/events";
import { useEventWorkspace } from "@/features/events/hooks/useEventWorkspace";
import { EventOverviewTab } from "@/features/events/components/EventOverviewTab";
import { EventGuestsTab } from "@/features/events/components/EventGuestsTab";
import { EventPlanningTab } from "@/features/events/components/EventPlanningTab";
import { EventFinanceTab } from "@/features/events/components/EventFinanceTab";
import { EventPollsTab } from "@/features/events/components/EventPollsTab";
import { EventDiscussionTab } from "@/features/events/components/EventDiscussionTab";
import { EventPhotosTab } from "@/features/events/components/EventPhotosTab";

export function EventWorkspace({
  event,
  members = [],
  onClose,
  onEdit,
  onChange,
  onPatch,
  onCancel,
  locale,
  currentUserId = null,
  currentUserName = "",
}) {
  const t = useTranslations("Events");
  const ws = useEventWorkspace({
    event,
    members,
    onChange,
    onPatch,
    locale,
    currentUserId,
    currentUserName,
  });

  return (
    <main id="main-content" className="mx-auto min-w-0 max-w-7xl space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onClose} className="gap-1.5 rounded-xl text-xs">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("backToEvents")}
        </Button>

        {ws.canManage && (
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onEdit?.(event)} className="gap-1.5 rounded-xl text-xs">
              <Settings2 aria-hidden="true" className="size-3.5" />
              {t("editEvent")}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" size="sm" className="gap-1.5 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  {t("cancelEvent")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("deleteConfirm.title")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("deleteConfirm.desc", { name: event.name })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => onCancel(event.id)}>
                    {t("cancelEvent")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <section className="relative overflow-hidden rounded-2xl border border-border bg-secondary-surface shadow-xs">
        <div className="relative flex min-h-56 flex-col justify-end p-5 sm:min-h-64 sm:p-6">
          <Image
            src={ws.coverSrc}
            alt={event.name}
            fill
            sizes="100vw"
            className="object-cover"
            unoptimized={ws.coverSrc.startsWith("data:") || ws.coverSrc.startsWith("blob:")}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 flex-1 text-white">
              <p className="text-xs font-medium text-white/85">
                {t(`categories.${event.category}`)} ·{" "}
                {t(ws.advanced ? "plannedEvent" : "simpleEvent")}
              </p>
              <h1 className="mt-1 text-xl font-bold leading-snug sm:text-2xl">
                {event.name}
              </h1>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck aria-hidden="true" className="size-3.5 shrink-0" />
                  {ws.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                  {event.location || t("locationTbd")}
                </span>
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-border bg-surface/95 px-4 py-2 text-center shadow-sm backdrop-blur-sm">
              <p className="text-xl font-bold tabular-nums text-primary">
                {ws.isPast ? "—" : formatLocalizedNumber(ws.countdown, locale)}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">
                {ws.isPast ? t("eventCompleted") : ws.countdown === 1 ? t("dayToGo") : t("daysToGo")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
        <div>
          <p className="text-xs text-muted-foreground">
            {t("organizedBy")}{" "}
            <span className="font-semibold text-foreground">
              {ws.organizerDisplay}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {t("attendanceSummary", {
              going: formatLocalizedNumber(ws.guestsBy("going"), locale),
              maybe: formatLocalizedNumber(ws.guestsBy("maybe"), locale),
              awaiting: formatLocalizedNumber(ws.guestsBy("awaiting"), locale),
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            aria-pressed={ws.myRsvp === "going"}
            variant={ws.myRsvp === "going" ? "default" : "outline"}
            onClick={() => ws.respond("going")}
            className="gap-1 rounded-xl text-xs"
          >
            <Check aria-hidden="true" className="size-3.5" />
            {t("going")}
          </Button>
          <Button
            type="button"
            size="sm"
            aria-pressed={ws.myRsvp === "maybe"}
            variant={ws.myRsvp === "maybe" ? "default" : "outline"}
            onClick={() => ws.respond("maybe")}
            className="rounded-xl text-xs"
          >
            {t("maybe")}
          </Button>
          <Button
            type="button"
            size="sm"
            aria-pressed={ws.myRsvp === "notGoing"}
            variant={ws.myRsvp === "notGoing" ? "secondary" : "outline"}
            onClick={() => ws.respond("notGoing")}
            className="rounded-xl text-xs"
          >
            {t("notGoing")}
          </Button>
        </div>
      </div>

      <Tabs value={ws.tab} onValueChange={ws.setTab} className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-secondary-surface/80 p-1">
          {ws.allTabs.map((key) => (
            <TabsTrigger
              key={key}
              value={key}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold"
            >
              {t(`tabs.${key}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-0">
          <EventOverviewTab
            event={event}
            date={ws.date}
            advanced={ws.advanced}
            tasks={ws.tasks}
            announcements={ws.announcements}
            progressValue={ws.progressValue}
            locale={locale}
          />
        </TabsContent>

        <TabsContent value="guests" className="mt-0">
          <EventGuestsTab
            guests={ws.guests}
            guestsBy={ws.guestsBy}
            members={members}
            meId={ws.meId}
            locale={locale}
            organizerDisplay={ws.organizerDisplay}
            coOrganizers={ws.coOrganizers}
            availableCoOrgs={ws.availableCoOrgs}
            selectedCoOrg={ws.selectedCoOrg}
            onSelectCoOrg={ws.setSelectedCoOrg}
            onAddCoOrganizer={ws.addCoOrganizer}
            canManage={ws.canManage}
          />
        </TabsContent>

        {ws.advanced && (
          <>
            <TabsContent value="planning" className="mt-0">
              <EventPlanningTab
                tasks={ws.tasks}
                agenda={ws.agenda}
                task={ws.task}
                onTaskChange={ws.setTask}
                onAddTask={ws.addTask}
                progressValue={ws.progressValue}
                locale={locale}
                onUpdate={ws.update}
                onPersist={ws.persistPatch}
                canManage={ws.canManage}
              />
            </TabsContent>

            <TabsContent value="finance" className="mt-0">
              <EventFinanceTab
                budget={event.budget}
                expenses={ws.expenses}
                contributions={ws.contributions}
                expense={ws.expense}
                onExpenseChange={ws.setExpense}
                onAddExpense={ws.addExpense}
                contribution={ws.contribution}
                onContributionChange={ws.setContribution}
                onAddContribution={ws.addContribution}
                money={ws.money}
                onUpdate={ws.update}
                onPersist={ws.persistPatch}
                canManage={ws.canManage}
              />
            </TabsContent>

            <TabsContent value="polls" className="mt-0">
              <EventPollsTab
                polls={ws.polls}
                meId={ws.meId}
                locale={locale}
                pollQuestion={ws.pollQuestion}
                onPollQuestionChange={ws.setPollQuestion}
                pollOptions={ws.pollOptions}
                onPollOptionsChange={ws.setPollOptions}
                onAddPoll={ws.addPoll}
                onUpdate={ws.update}
                onPersist={ws.persistPatch}
                canManage={ws.canManage}
              />
            </TabsContent>

            <TabsContent value="discussion" className="mt-0">
              <EventDiscussionTab
                comments={ws.comments}
                meId={ws.meId}
                intlLocale={ws.intlLocale}
                comment={ws.comment}
                onCommentChange={ws.setComment}
                onAddComment={ws.addComment}
                editingCommentId={ws.editingCommentId}
                onEditingCommentIdChange={ws.setEditingCommentId}
                editingCommentText={ws.editingCommentText}
                onEditingCommentTextChange={ws.setEditingCommentText}
                onSaveCommentEdit={ws.saveCommentEdit}
                onDeleteComment={ws.deleteComment}
              />
            </TabsContent>

            <TabsContent value="photos" className="mt-0">
              <EventPhotosTab
                photos={ws.photos}
                onAddPhotos={ws.addPhotos}
                onSelectPhoto={ws.setViewer}
                canManage={ws.canManage}
              />
            </TabsContent>
          </>
        )}

        {ws.canManage && (
          <TabsContent value="settings" className="mt-0">
            <section className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-5 shadow-2xs">
              <h2 className="text-card-heading font-semibold text-foreground">
                {t("eventSettings")}
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {t("settingsDescription")}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit?.(event)}
                  className="rounded-xl text-xs"
                >
                  {t("editEvent")}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="destructive" size="sm" className="rounded-xl text-xs">
                      {t("cancelEvent")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("deleteConfirm.title")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("deleteConfirm.desc", { name: event.name })}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => onCancel(event.id)}>
                        {t("cancelEvent")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </section>
          </TabsContent>
        )}
      </Tabs>

      <Dialog
        open={ws.viewer !== null}
        onOpenChange={(value) => {
          if (!value) ws.setViewer(null);
        }}
      >
        <DialogContent className="max-w-4xl">
          <DialogTitle className="sr-only">{t("photoViewer")}</DialogTitle>
          {ws.viewer && (
            <div className="relative h-[70vh] w-full">
              <Image
                src={ws.viewer.src}
                alt={ws.viewer.name}
                fill
                sizes="90vw"
                className="object-contain"
                unoptimized
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
