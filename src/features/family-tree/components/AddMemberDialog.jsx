"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Camera, Link2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateActiveSpace } from "@/features/family-management/client";

const makeId = () => globalThis.crypto?.randomUUID?.() || `person-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function AddMemberDialog({
  space,
  onAction,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  defaultRelation = "none",
  targetPerson = null,
  members = [],
  selfId = null,
  showTrigger = true,
  allowTargetSelection = showTrigger,
  initialMember = null,
  onAdded,
}) {
  const t = useTranslations("FamilyWorkspace");
  const tree = useTranslations("FamilyTree");
  const locale = useLocale();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = controlledOnOpenChange || setInternalOpen;

  const [name, setName] = useState("");
  const [linkedUserId, setLinkedUserId] = useState(null);
  const [gender, setGender] = useState("unspecified");
  const [relation, setRelation] = useState(defaultRelation);
  const defaultTargetId = allowTargetSelection
    ? selfId || targetPerson?.id || members[0]?.id || ""
    : targetPerson?.id || selfId || "";
  const [connectTargetId, setConnectTargetId] = useState(defaultTargetId);
  const [birthYear, setBirthYear] = useState("");
  const [isDeceased, setIsDeceased] = useState(false);
  const [deathYear, setDeathYear] = useState("");
  const [biography, setBiography] = useState("");
  const [customPhoto, setCustomPhoto] = useState(null);
  const [distinct, setDistinct] = useState(false);
  const [pending, setPending] = useState(false);
  const canDirectAdd = !space.isDbSpace || ["OWNER", "ADMIN"].includes(space.role);
  const unplacedMembers =
    canDirectAdd && space.isDbSpace && Array.isArray(space.unplacedMembers)
      ? space.unplacedMembers
      : [];
  const addHint = space.isDbSpace ? t(canDirectAdd ? "directAddHint" : "submitDraftHint") : t("draftHint");
  const maxYear = new Date().getFullYear();

  useEffect(() => {
    if (!open) return;
    setRelation(defaultRelation);
    setConnectTargetId(
      allowTargetSelection
        ? selfId || targetPerson?.id || members[0]?.id || ""
        : targetPerson?.id || selfId || ""
    );
    if (initialMember?.userId) {
      setLinkedUserId(initialMember.userId);
      setName(initialMember.displayName || "");
      setBirthYear(initialMember.birthYear ? String(initialMember.birthYear) : "");
      setDistinct(false);
    } else {
      setLinkedUserId(null);
    }
  }, [open, allowTargetSelection, targetPerson?.id, selfId, defaultRelation, members, initialMember]);

  function selectJoinedMember(member) {
    if (!member || linkedUserId === member.userId) {
      setLinkedUserId(null);
      setName("");
      setBirthYear("");
      setDistinct(false);
      return;
    }
    setLinkedUserId(member.userId);
    setName(member.displayName || "");
    setBirthYear(member.birthYear ? String(member.birthYear) : "");
    setDistinct(false);
  }

  const activeTarget =
    members.find((person) => person.id === connectTargetId) || targetPerson || null;

  const duplicate = space.persons.some(
    (person) => person.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase(),
  );

  function pickPhoto(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setCustomPhoto(reader.result);
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function submit(event) {
    event.preventDefault();
    if (pending || !name.trim() || (duplicate && !distinct)) return;

    const trimmedName = name.trim();
    const parsedBirth = birthYear ? Number(birthYear) : undefined;
    const parsedDeath = isDeceased && deathYear ? Number(deathYear) : undefined;

    if (space.isDbSpace) {
      setPending(true);
      try {
        const endpoint = canDirectAdd
          ? `/api/family-spaces/${space.id}/people/quick-add`
          : `/api/family-spaces/${space.id}/people`;
        const payload = canDirectAdd
          ? {
              name: trimmedName,
              gender: gender === "male" || gender === "female" ? gender : null,
              birthYear: parsedBirth ?? null,
              deathYear: parsedDeath ?? null,
              isDeceased,
              biography: biography.trim() || null,
              relation: relation !== "none" ? relation : null,
              targetPersonId: activeTarget?.id || null,
              ...(linkedUserId ? { linkedUserId } : {}),
            }
          : {
              name: trimmedName,
              lang: /[\u0980-\u09ff]/.test(trimmedName) ? "bn" : locale,
              gender: gender === "male" || gender === "female" ? gender : null,
              birthYear: parsedBirth ?? null,
              deathYear: parsedDeath ?? null,
              isDeceased,
              biography: biography.trim() || null,
            };
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "generic");
        const createdId = canDirectAdd ? result?.person?.id : result?.id;
        if (typeof createdId !== "string") throw new Error("generic");

        toast.success(canDirectAdd ? tree("memberAddedToast", { name: trimmedName }) : t("draftSubmitted", { name: trimmedName }));
        setName("");
        setLinkedUserId(null);
        setGender("unspecified");
        setBirthYear("");
        setIsDeceased(false);
        setDeathYear("");
        setBiography("");
        setCustomPhoto(null);
        setDistinct(false);
        setOpen(false);
        try {
          await onAdded?.(createdId, canDirectAdd ? {} : { draft: true });
        } catch (error) {
          onAction(() => { throw error; });
        }
      } catch (error) {
        onAction(() => { throw error; });
      } finally {
        setPending(false);
      }
      return;
    }

    const newId = makeId();

    const ok = onAction(() =>
      updateActiveSpace(space.id, "personAdded", (current) => {
        const newPerson = {
          id: newId,
          uid: `FT-${Math.floor(1000 + Math.random() * 9000)}`,
          name: trimmedName,
          lang: /[\u0980-\u09ff]/.test(trimmedName) ? "bn" : locale,
          draft: false,
          revision: 0,
          birthYear: Number.isFinite(parsedBirth) ? parsedBirth : undefined,
          deathYear: Number.isFinite(parsedDeath) ? parsedDeath : undefined,
          isDeceased,
          gender: gender === "male" || gender === "female" ? gender : undefined,
          biography: biography.trim() || undefined,
          customPhoto: customPhoto || undefined,
        };

        const nextRelationships = [...current.relationships];
        if (activeTarget && relation !== "none") {
          if (relation === "parent") {
            nextRelationships.push({ id: `${newId}:${activeTarget.id}`, from: newId, to: activeTarget.id, type: "parent" });
          } else if (relation === "child") {
            nextRelationships.push({ id: `${activeTarget.id}:${newId}`, from: activeTarget.id, to: newId, type: "parent" });
          } else if (relation === "partner") {
            nextRelationships.push({ id: `partner:${activeTarget.id}:${newId}`, from: activeTarget.id, to: newId, type: "partner" });
          } else if (relation === "sibling") {
            const targetParents = current.relationships
              .filter((r) => r.type === "parent" && r.to === activeTarget.id)
              .map((r) => r.from);
            if (targetParents.length) {
              for (const pid of targetParents) {
                nextRelationships.push({ id: `${pid}:${newId}`, from: pid, to: newId, type: "parent" });
              }
            } else {
              nextRelationships.push({ id: `rel:${activeTarget.id}:${newId}`, from: activeTarget.id, to: newId, type: "reportedRelative" });
            }
          }
        }

        return {
          ...current,
          persons: [...current.persons, newPerson],
          relationships: nextRelationships,
        };
      }),
    );

    if (ok) {
      toast.success(tree("memberAddedToast", { name: trimmedName }));
      setName("");
      setGender("unspecified");
      setBirthYear("");
      setIsDeceased(false);
      setDeathYear("");
      setBiography("");
      setCustomPhoto(null);
      setDistinct(false);
      setOpen(false);
      onAdded?.(newId);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!pending || next) setOpen(next); }}>
      {showTrigger && (
        <DialogTrigger asChild>
          <Button size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
            <UserPlus aria-hidden="true" className="size-4" />
            {t("addDraft")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle>{t("addDraft")}</DialogTitle>
          <DialogDescription>
            {activeTarget && canDirectAdd && relation !== "none"
              ? tree("quickAddSubtitle", { relation: tree(`quickRelations.${relation}`), name: activeTarget.name })
              : addHint}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={submit}>
          {/* Optional Photo Upload (local spaces only) */}
          {!space.isDbSpace && (
            <div className="flex items-center gap-3.5">
              <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-secondary-surface">
                {customPhoto ? (
                  <Image src={customPhoto} alt="" fill sizes="56px" className="object-cover" unoptimized />
                ) : (
                  <Camera className="size-5 text-muted-foreground" />
                )}
              </div>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-secondary-surface">
                <Camera className="size-3.5 text-primary" />
                {tree("uploadPhoto")}
                <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
              </label>
            </div>
          )}

          {unplacedMembers.length > 0 && (
            <div className="space-y-2 rounded-xl border border-primary/25 bg-primary-soft/30 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">{t("pickJoinedMember")}</p>
                <p className="text-[11px] text-muted-foreground">{t("pickJoinedMemberHint")}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unplacedMembers.map((member) => {
                  const selected = linkedUserId === member.userId;
                  return (
                    <button
                      key={member.userId}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectJoinedMember(member)}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary-soft/50"
                      }`}
                    >
                      <span lang={/[\u0980-\u09ff]/.test(member.displayName) ? "bn" : "en"}>
                        {member.displayName}
                      </span>
                    </button>
                  );
                })}
                {linkedUserId && (
                  <button
                    type="button"
                    onClick={() => selectJoinedMember(null)}
                    className="inline-flex min-h-8 items-center rounded-full border border-dashed border-border px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                  >
                    {t("manualPersonOption")}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="draft-name" className="text-xs font-semibold">{t("personName")}</Label>
            <Input
              id="draft-name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setDistinct(false);
              }}
              placeholder={tree("namePlaceholder")}
              className="rounded-xl"
            />
            {linkedUserId && (
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                <Link2 aria-hidden="true" className="size-3" />
                {t("linkedAccountBadge")}
              </p>
            )}
          </div>

          {duplicate && (
            <div className="rounded-xl border border-warning bg-warning-soft p-3">
              <p className="text-xs">{t("duplicateName")}</p>
              <label className="mt-2 flex items-center gap-2 text-xs">
                <input type="checkbox" checked={distinct} onChange={(event) => setDistinct(event.target.checked)} />
                {t("differentPerson")}
              </label>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{tree("genderLabel")}</Label>
            <div role="group" aria-label={tree("genderLabel")} className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary-surface/70 p-1">
              {["male", "female", "unspecified"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={gender === opt}
                  onClick={() => setGender(opt)}
                  className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                    gender === opt
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
                  }`}
                >
                  {tree(`genderOptions.${opt}`)}
                </button>
              ))}
            </div>
          </div>

          {allowTargetSelection && canDirectAdd && members.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="add-member-target" className="text-xs font-semibold">{tree("connectTargetLabel")}</Label>
              <Select value={activeTarget?.id || ""} onValueChange={setConnectTargetId}>
                <SelectTrigger id="add-member-target" className="w-full rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {members.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      <span lang={person.lang || "en"}>
                        {person.name}
                        {person.id === selfId ? ` (${tree("roles.self")})` : ""}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {activeTarget && canDirectAdd && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{tree("connectToPerson", { name: activeTarget.name })}</Label>
              <Select value={relation} onValueChange={setRelation}>
                <SelectTrigger className="w-full rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{tree("quickRelations.none")}</SelectItem>
                  <SelectItem value="parent">{tree("quickRelations.parent")}</SelectItem>
                  <SelectItem value="partner">{tree("quickRelations.partner")}</SelectItem>
                  <SelectItem value="child">{tree("quickRelations.child")}</SelectItem>
                  <SelectItem value="sibling">{tree("quickRelations.sibling")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="add-birth-year" className="text-xs font-semibold">{tree("birthYearOptional")}</Label>
              <Input
                id="add-birth-year"
                type="number"
                min={1000}
                max={maxYear}
                placeholder="1975"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="flex flex-col justify-end space-y-1.5">
              <div className="flex h-9 items-center justify-between rounded-xl border border-border px-3">
                <span className="text-xs font-medium">{tree("deceasedLabel")}</span>
                <Switch checked={isDeceased} onCheckedChange={setIsDeceased} aria-label={tree("deceasedLabel")} />
              </div>
            </div>
          </div>

          {isDeceased && (
            <div className="space-y-1.5">
              <Label htmlFor="add-death-year" className="text-xs font-semibold">{tree("deathYearOptional")}</Label>
              <Input
                id="add-death-year"
                type="number"
                min={1000}
                max={maxYear}
                placeholder="2022"
                value={deathYear}
                onChange={(e) => setDeathYear(e.target.value)}
                className="rounded-xl"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="add-bio" className="text-xs font-semibold">{tree("bioOptional")}</Label>
            <Textarea
              id="add-bio"
              rows={2}
              maxLength={300}
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              placeholder={tree("bioPlaceholder")}
              className="rounded-xl text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border/70 pt-3">
            <Button variant="outline" type="button" disabled={pending} className="rounded-xl" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={pending || !name.trim() || (duplicate && !distinct)} className="rounded-xl">
              {t(canDirectAdd ? "save" : "saveDraft")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
