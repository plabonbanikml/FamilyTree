"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CARE_CATEGORIES } from "@/features/family-care/utils/care";

export function CareAccessTab({
  currentUserId,
  familyMembers,
  acceptedGrants,
  pendingGrants,
  activityHistory,
  requestOpen,
  onRequestOpenChange,
  requestTarget,
  onRequestTargetChange,
  requestCategories,
  onRequestCategoriesChange,
  busy,
  onPostCare,
}) {
  const t = useTranslations("FamilyCare");
  const format = useFormatter();
  const incomingPending = pendingGrants.filter(
    (req) => req.caregiverId !== currentUserId
  );
  const outgoingPending = pendingGrants.filter(
    (req) => req.caregiverId === currentUserId
  );

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              {t("careConnections")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("consentPrivateNote")}
            </p>
          </div>
          <Dialog open={requestOpen} onOpenChange={onRequestOpenChange}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="rounded-xl text-xs">
                {t("requestCareAccess")}
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader>
                <DialogTitle>{t("requestCareAccess")}</DialogTitle>
                <DialogDescription>{t("consentPrivateNote")}</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const selectedPerson = familyMembers.length
                    ? familyMembers.find((person) => person.id === requestTarget) || familyMembers[0]
                    : null;
                  const recipientName = selectedPerson?.name || requestTarget;
                  if (!recipientName) return;
                  const ok = await onPostCare(
                    {
                      action: "requestAccess",
                      recipientName,
                      recipientPersonId: selectedPerson?.personId || null,
                      categories: requestCategories,
                    },
                    "requestSent"
                  );
                  if (ok) onRequestOpenChange(false);
                }}
                className="space-y-4"
              >
                <label className="block space-y-1.5 text-xs font-semibold">
                  {t("person")}
                  {familyMembers.length > 0 ? (
                    <Select
                      value={familyMembers.some((person) => person.id === requestTarget)
                        ? requestTarget
                        : familyMembers[0].id}
                      onValueChange={onRequestTargetChange}
                    >
                      <SelectTrigger className="w-full rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {familyMembers.map((person) => (
                          <SelectItem key={person.id} value={person.id}>
                            {person.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={requestTarget}
                      onChange={(e) => onRequestTargetChange(e.target.value)}
                      required
                    />
                  )}
                </label>
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold">
                    {t("permissionCategories")}
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {CARE_CATEGORIES.map((category) => (
                      <label
                        key={category}
                        className="flex items-center gap-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={requestCategories.includes(category)}
                          onChange={(e) =>
                            onRequestCategoriesChange((current) =>
                              e.target.checked
                                ? [...current, category]
                                : current.filter((item) => item !== category)
                            )
                          }
                          className="accent-primary"
                        />
                        {t(`categories.${category}`)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Button type="submit" disabled={busy} className="rounded-xl">
                  {t("sendRequest")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="mt-4 space-y-2">
          {acceptedGrants.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("noCareConnections")}
            </p>
          ) : (
            acceptedGrants.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary-surface/70 p-3"
              >
                <p className="text-xs font-medium text-foreground">
                  {grant.caregiverName} → {grant.recipientName}
                  <small className="block text-[0.7rem] text-muted-foreground">
                    {grant.categories
                      .map((key) => t(`categories.${key}`))
                      .join(", ")}
                  </small>
                </p>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      className="h-8 rounded-lg text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      {t("revokeAccess")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t("revokeConfirmTitle")}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("revokeConfirmDescription")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() =>
                          onPostCare(
                            {
                              action: "respondAccess",
                              grantId: grant.id,
                              status: "revoked",
                            },
                            "accessRevoked"
                          )
                        }
                      >
                        {t("revokeAccess")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))
          )}
        </div>

        {incomingPending.length > 0 && (
          <>
            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t("pendingCareRequests")}
            </h3>
            {incomingPending.map((req) => (
              <div key={req.id} className="mt-2 rounded-xl border border-border p-3">
                <p className="text-xs font-semibold text-foreground">
                  {req.caregiverName} → {req.recipientName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {req.categories
                    .map((key) => t(`categories.${key}`))
                    .join(", ")}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    className="h-8 rounded-lg text-xs"
                    onClick={() =>
                      onPostCare({
                        action: "respondAccess",
                        grantId: req.id,
                        status: "accepted",
                      })
                    }
                  >
                    {t("accept")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    className="h-8 rounded-lg text-xs"
                    onClick={() =>
                      onPostCare({
                        action: "respondAccess",
                        grantId: req.id,
                        status: "declined",
                      })
                    }
                  >
                    {t("decline")}
                  </Button>
                </div>
              </div>
            ))}
          </>
        )}

        {outgoingPending.length > 0 && (
          <>
            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t("outgoingCareRequests")}
            </h3>
            {outgoingPending.map((req) => (
              <div
                key={req.id}
                className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3"
              >
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    {req.caregiverName} → {req.recipientName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {req.categories
                      .map((key) => t(`categories.${key}`))
                      .join(", ")}
                    {" · "}
                    {t("waitingForResponse")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  className="h-8 rounded-lg text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() =>
                    onPostCare(
                      {
                        action: "respondAccess",
                        grantId: req.id,
                        status: "revoked",
                      },
                      "accessRevoked"
                    )
                  }
                >
                  {t("cancelRequest")}
                </Button>
              </div>
            ))}
          </>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-sm font-bold text-foreground">{t("careActivity")}</h2>
        <div className="mt-3 space-y-2">
          {activityHistory.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("noActivity")}</p>
          ) : (
            activityHistory.slice(0, 8).map((item) => (
              <p
                key={item.id}
                className="flex flex-wrap items-center gap-2 rounded-xl bg-secondary-surface/60 px-3 py-2 text-xs"
              >
                <CheckCheck aria-hidden="true" className="size-4 text-success" />
                <span className="font-medium text-foreground">{item.label}</span>
                <span className="text-muted-foreground">
                  · {t(`statuses.${item.status}`)}
                </span>
                <time className="ml-auto text-[0.7rem] text-muted-foreground">
                  {format.dateTime(new Date(`${item.date}T${item.time}`), "short")}
                </time>
              </p>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
