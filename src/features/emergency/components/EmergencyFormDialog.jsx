"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { useEmergencyForm } from "@/features/emergency/hooks/useEmergencyForm";
import { EMERGENCY_CATEGORIES } from "@/features/emergency/utils/emergency";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function EmergencyFormDialog({
  members = [],
  currentUserName = "",
  onCreated,
  children,
}) {
  const t = useTranslations("EmergencyFeed");
  const {
    open,
    setOpen,
    submitting,
    error,
    form,
    memberOptions,
    update,
    handleOpenChange,
    submit,
  } = useEmergencyForm({ members, currentUserName, onCreated });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button className="rounded-xl">
            <Plus aria-hidden="true" className="size-4" />
            {t("createEmergency")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("quickPost")}</DialogTitle>
          <DialogDescription>{t("formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="emergency-title">{t("titleLabel")}</Label>
            <Input
              id="emergency-title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              maxLength={120}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("category")}</Label>
            <Select
              value={form.category}
              onValueChange={(value) => update("category", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EMERGENCY_CATEGORIES.map((key) => (
                  <SelectItem key={key} value={key}>
                    {t(`categories.${key}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("priority")}</Label>
            <Select
              value={form.priority}
              onValueChange={(value) => update("priority", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["critical", "urgent", "high", "normal"].map((key) => (
                  <SelectItem key={key} value={key}>
                    {t(`priorities.${key}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("affectedMember")}</Label>
            {memberOptions.length > 0 ? (
              <Select
                value={form.affectedMemberName || memberOptions[0].name}
                onValueChange={(value) => update("affectedMemberName", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {memberOptions.map((person) => (
                    <SelectItem key={person.id} value={person.name}>
                      {person.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={form.affectedMemberName}
                onChange={(e) => update("affectedMemberName", e.target.value)}
                maxLength={120}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emergency-location">{t("location")}</Label>
            <Input
              id="emergency-location"
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
              maxLength={160}
            />
          </div>

          {form.category === "blood" && (
            <div className="space-y-1.5">
              <Label>{t("bloodGroupLabel")}</Label>
              <Select
                value={form.bloodGroup}
                onValueChange={(value) => update("bloodGroup", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("bloodGroupLabel")} />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD_GROUPS.map((bg) => (
                    <SelectItem key={bg} value={bg}>
                      {bg}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="emergency-phone">{t("contactPhoneLabel")}</Label>
            <Input
              id="emergency-phone"
              type="tel"
              value={form.contactPhone}
              onChange={(e) => update("contactPhone", e.target.value)}
              maxLength={40}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("visibility")}</Label>
            <Select
              value={form.visibility}
              onValueChange={(value) => update("visibility", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="family">{t("familyOnly")}</SelectItem>
                <SelectItem value="selected">{t("selectedMembers")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="emergency-description">{t("description")}</Label>
            <Textarea
              id="emergency-description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              maxLength={1200}
              required
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="emergency-tasks">{t("initialTasksLabel")}</Label>
            <Input
              id="emergency-tasks"
              value={form.tasksInput}
              onChange={(e) => update("tasksInput", e.target.value)}
              placeholder={t("initialTasksPlaceholder")}
            />
          </div>

          {error && (
            <p role="alert" className="text-caption text-destructive sm:col-span-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-3 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t("saving") : t("saveEmergency")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
