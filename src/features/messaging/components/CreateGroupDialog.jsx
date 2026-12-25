"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Users } from "lucide-react";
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
import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function CreateGroupDialog({
  open,
  onOpenChange,
  spaces = [],
  creating,
  onSubmit,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();

  const [groupName, setGroupName] = useState("");
  const [groupSpaceId, setGroupSpaceId] = useState("");
  const [groupMemberIds, setGroupMemberIds] = useState([]);

  const effectiveSpaceId = groupSpaceId || spaces[0]?.id || "";
  const selectedSpaceMembers = useMemo(() => {
    const sp = spaces.find((item) => item.id === effectiveSpaceId) || spaces[0];
    return sp?.members || [];
  }, [spaces, effectiveSpaceId]);

  async function handleSubmit(event) {
    event.preventDefault();
    const ok = await onSubmit({
      spaceId: effectiveSpaceId,
      name: groupName.trim(),
      memberIds: groupMemberIds,
    });
    if (ok) {
      setGroupName("");
      setGroupMemberIds([]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users aria-hidden="true" className="size-4 text-primary" />
            {t("living.groupsCreate.title")}
          </DialogTitle>
          <DialogDescription>{t("living.groupsCreate.desc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {spaces.length > 1 && (
            <label className="block text-caption font-medium">
              {t("living.groupsCreate.spaceLabel")}
              <Select
                value={effectiveSpaceId}
                onValueChange={(val) => {
                  setGroupSpaceId(val);
                  setGroupMemberIds([]);
                }}
              >
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {spaces.map((sp) => (
                    <SelectItem key={sp.id} value={sp.id}>
                      {sp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          )}

          <label className="block text-caption font-medium">
            {t("living.groupsCreate.nameLabel")}
            <Input
              className="mt-1.5"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder={t("living.groupsCreate.namePlaceholder")}
              required
              maxLength={80}
            />
          </label>

          <div className="space-y-2">
            <p className="text-caption font-medium text-foreground">
              {t("living.selectMembers")} (
              {format.number(groupMemberIds.length)})
            </p>
            <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-secondary-surface/35 p-2">
              {selectedSpaceMembers.map((member) => {
                const checked = groupMemberIds.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface"
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={checked}
                      onChange={(e) =>
                        setGroupMemberIds((curr) =>
                          e.target.checked
                            ? [...curr, member.id]
                            : curr.filter((existing) => existing !== member.id)
                        )
                      }
                    />
                    <MemberAvatar
                      person={{ name: member.name }}
                      className="size-7 text-[0.65rem]"
                      sizes="28px"
                    />
                    <span className="truncate text-caption text-foreground">
                      {member.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("living.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                creating || !groupName.trim() || groupMemberIds.length === 0
              }
            >
              {t("living.groupsCreate.createButton")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
