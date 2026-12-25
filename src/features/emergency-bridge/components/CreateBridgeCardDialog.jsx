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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BLOOD_GROUPS } from "@/features/emergency-bridge/hooks/useEmergencyBridge";

export function CreateBridgeCardDialog({
  open,
  onOpenChange,
  newCard,
  onNewCardChange,
  familyNames,
  saving,
  onSubmit,
}) {
  const t = useTranslations("EmergencyBridge");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("createCardButton")}</DialogTitle>
          <DialogDescription>{t("emptyDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block text-caption font-medium">
            {t("personNameLabel")}
            <Input
              list="bridge-family-names"
              className="mt-1"
              value={newCard.personName}
              onChange={(e) =>
                onNewCardChange((c) => ({ ...c, personName: e.target.value }))
              }
              required
            />
            <datalist id="bridge-family-names">
              {familyNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-caption font-medium">
              {t("relationLabel")}
              <Input
                className="mt-1"
                value={newCard.relationLabel}
                onChange={(e) =>
                  onNewCardChange((c) => ({
                    ...c,
                    relationLabel: e.target.value,
                  }))
                }
              />
            </label>
            <label className="block text-caption font-medium">
              {t("fields.bloodGroup")}
              <Select
                value={newCard.bloodGroup}
                onValueChange={(val) =>
                  onNewCardChange((c) => ({ ...c, bloodGroup: val }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD_GROUPS.map((bg) => (
                    <SelectItem key={bg} value={bg}>
                      {bg}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-caption font-medium">
              {t("emergencyContactNameLabel")}
              <Input
                className="mt-1"
                value={newCard.emergencyContactName}
                onChange={(e) =>
                  onNewCardChange((c) => ({
                    ...c,
                    emergencyContactName: e.target.value,
                  }))
                }
                required
              />
            </label>
            <label className="block text-caption font-medium">
              {t("emergencyContactPhoneLabel")}
              <Input
                className="mt-1"
                type="tel"
                value={newCard.emergencyContactPhone}
                onChange={(e) =>
                  onNewCardChange((c) => ({
                    ...c,
                    emergencyContactPhone: e.target.value,
                  }))
                }
                required
              />
            </label>
          </div>
          <label className="block text-caption font-medium">
            {t("fields.allergies")}
            <Input
              className="mt-1"
              value={newCard.allergies}
              onChange={(e) =>
                onNewCardChange((c) => ({ ...c, allergies: e.target.value }))
              }
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {t("createCardButton")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
