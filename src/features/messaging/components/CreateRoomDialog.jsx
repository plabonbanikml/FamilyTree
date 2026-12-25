"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Video } from "lucide-react";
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

export function CreateRoomDialog({ open, onOpenChange, creating, onSubmit }) {
  const t = useTranslations("Messaging");
  const [roomName, setRoomName] = useState("");
  const [roomMode, setRoomMode] = useState("video");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!roomName.trim()) return;
    const ok = await onSubmit({
      name: roomName.trim(),
      mode: roomMode,
      mediaUrl: null,
    });
    if (ok) {
      setRoomName("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Video aria-hidden="true" className="size-4 text-primary" />
            {t("living.rooms.createTitle")}
          </DialogTitle>
          <DialogDescription>{t("living.rooms.createDesc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-caption font-medium">
            {t("living.rooms.nameLabel")}
            <Input
              className="mt-1.5"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder={t("living.rooms.namePlaceholder")}
              required
              maxLength={80}
            />
          </label>

          <label className="block text-caption font-medium">
            {t("living.rooms.typeLabel")}
            <Select value={roomMode} onValueChange={setRoomMode}>
              <SelectTrigger className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="video">
                  {t("living.rooms.modeVideo")}
                </SelectItem>
                <SelectItem value="voice">
                  {t("living.rooms.modeVoice")}
                </SelectItem>
              </SelectContent>
            </Select>
          </label>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("living.cancel")}
            </Button>
            <Button type="submit" disabled={creating || !roomName.trim()}>
              {t("living.rooms.startButton")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
