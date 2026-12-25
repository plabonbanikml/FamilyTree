"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isValidCareRange } from "@/features/family-care/utils/care";

export function MedicationScheduleDialog({
  scheduleMedicine,
  onClose,
  scheduleForm,
  onFormChange,
  busy,
  onPostCare,
}) {
  const t = useTranslations("FamilyCare");

  return (
    <Dialog
      open={Boolean(scheduleMedicine)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>{t("createMedicationSchedule")}</DialogTitle>
          <DialogDescription>{t("manualScheduleNote")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!scheduleMedicine) return;
            const times = scheduleForm.times
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
            if (
              !times.length ||
              !isValidCareRange(scheduleForm.startDate, scheduleForm.endDate)
            ) {
              return;
            }
            const ok = await onPostCare(
              {
                action: "createTask",
                recipientName: scheduleMedicine.recipientName,
                title: scheduleForm.title.trim() || scheduleMedicine.medicine,
                category: "medical",
                instructions: [scheduleForm.dosage, scheduleForm.instructions]
                  .filter(Boolean)
                  .join(" · "),
                startDate: scheduleForm.startDate,
                endDate: scheduleForm.endDate,
                times,
                recurrence: "daily",
                prescriptionId: scheduleMedicine.id,
              },
              "statusUpdateSent"
            );
            if (ok) onClose();
          }}
          className="space-y-3"
        >
          <Input
            value={scheduleForm.title}
            onChange={(e) =>
              onFormChange({ ...scheduleForm, title: e.target.value })
            }
            placeholder={t("medicineName")}
            aria-label={t("medicineName")}
            required
            className="rounded-xl"
          />
          <Input
            value={scheduleForm.dosage}
            onChange={(e) =>
              onFormChange({ ...scheduleForm, dosage: e.target.value })
            }
            placeholder={t("prescribedDosage")}
            aria-label={t("prescribedDosage")}
            className="rounded-xl"
          />
          <Input
            value={scheduleForm.instructions}
            onChange={(e) =>
              onFormChange({ ...scheduleForm, instructions: e.target.value })
            }
            placeholder={t("instructions")}
            aria-label={t("instructions")}
            className="rounded-xl"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="date"
              value={scheduleForm.startDate}
              onChange={(e) =>
                onFormChange({ ...scheduleForm, startDate: e.target.value })
              }
              aria-label={t("startDate")}
              className="rounded-xl"
            />
            <Input
              type="date"
              value={scheduleForm.endDate}
              onChange={(e) =>
                onFormChange({ ...scheduleForm, endDate: e.target.value })
              }
              aria-label={t("endDate")}
              className="rounded-xl"
            />
          </div>
          <Input
            value={scheduleForm.times}
            onChange={(e) =>
              onFormChange({ ...scheduleForm, times: e.target.value })
            }
            placeholder={t("timesHint")}
            aria-label={t("timesHint")}
            className="rounded-xl"
          />
          <p className="text-xs text-muted-foreground">{t("noMedicalAdvice")}</p>
          <Button type="submit" disabled={busy} className="rounded-xl">
            {t("saveSchedule")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
