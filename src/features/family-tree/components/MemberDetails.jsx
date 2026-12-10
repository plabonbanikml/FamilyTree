import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { BookHeart, ChevronRight, GitBranch, Link2, Pencil, UserPlus, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FAMILY_MEMBERS } from "@/mocks/familyTree";
import { getGenerationTheme, getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";

export function MemberDetails({
  memberId,
  members,
  selfId = null,
  onEdit,
  onManageRelationships,
  onSelectMember,
  onQuickAdd,
  canEdit = true,
  showProfileLink = false,
  hideHeading = false,
  descendantCount = 0,
  descendantsCollapsed = false,
  onToggleDescendants,
}) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const detailsText = useTranslations("RealFamilyTree");
  const format = useFormatter();

  const member = members.find((item) => item.id === memberId);
  const sortedGenerations = [...new Set(members.map((item) => item.generation))].sort((a, b) => a - b);
  const generationIndex = member ? sortedGenerations.indexOf(member.generation) + 1 : 0;
  const theme = getGenerationTheme(Math.max(0, generationIndex - 1));
  const hasKnownGeneration =
    member && (member.parentIds.length > 0 || members.some((person) => person.parentIds.includes(member.id)));

  const connections = member
    ? [
        ...member.parentIds.map((id) => ({
          id,
          label: workspace(`connectionLabels.${member.parentLinkTypes?.[id] || "parent"}`),
        })),
        ...members
          .filter((person) => person.parentIds.includes(member.id))
          .map((person) => ({ id: person.id, label: workspace("connectionLabels.child") })),
        ...member.spouseIds.map((id) => ({ id, label: workspace("connectionLabels.partner") })),
        ...member.relationLinks.map((link) => ({
          id: link.memberId,
          label: workspace(`connectionLabels.${link.type}`),
        })),
        ...members.flatMap((person) =>
          person.relationLinks
            .filter((link) => link.memberId === member.id)
            .map((link) => ({
              id: person.id,
              label: workspace(
                `connectionLabels.${
                  link.type === "guardian"
                    ? "protectedByGuardian"
                    : link.type === "stepParent"
                      ? "protectedByStepParent"
                      : link.type
                }`,
              ),
            })),
        ),
      ]
    : [];

  const portrait = member ? getMemberPortrait(member.id, member.customPhoto) : null;
  const roleKey = member ? getSmartRoleKey(member, members, selfId) : "relative";
  const roleLabel = t.has(`roles.${roleKey}`) ? t(`roles.${roleKey}`) : t("roles.relative");
  const hasProfileRoute =
    member && (showProfileLink || FAMILY_MEMBERS.some((person) => person.id === member.id && person.name === member.name));

  return (
    <Card className="min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-xs">
      {member ? (
        <>
          {/* Soft Heirloom Header Banner */}
          <div className="border-b border-border/60 bg-gradient-to-br from-primary-soft/65 via-[#FAF7F2] to-amber-50/45 px-5 pt-5 pb-4">
            {!hideHeading && (
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("detailsTitle")}
              </p>
            )}
            <div className="flex items-center gap-3.5">
              <div className={`relative size-14 shrink-0 overflow-hidden rounded-2xl ring-2 shadow-xs ${theme.ring}`}>
                {portrait ? (
                  <Image src={portrait} alt={member.name} fill sizes="56px" className="object-cover" />
                ) : (
                  <span className={`flex size-full items-center justify-center text-base font-bold ${theme.avatarBg}`}>
                    {member.initials}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p lang={member.lang || "en"} className="truncate text-base font-bold leading-snug text-foreground">
                  {member.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${theme.badge}`}>
                    {roleLabel}
                  </span>
                  {hasKnownGeneration && (
                    <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border/70">
                      {t("generationValue", { count: generationIndex })}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <CardContent className="space-y-4 p-5">
            {/* Primary & Secondary Action Buttons */}
            <div className="space-y-2">
              <Button type="button" onClick={onManageRelationships} className="w-full gap-1.5 rounded-xl">
                <Link2 aria-hidden="true" className="size-4" />
                {workspace("manageRelationships")}
              </Button>
              <div className={`grid gap-2 ${canEdit && hasProfileRoute ? "grid-cols-2" : "grid-cols-1"}`}>
                {canEdit && (
                  <Button type="button" variant="outline" size="sm" onClick={() => onEdit(member)} className="h-9 gap-1.5 rounded-xl text-xs">
                    <Pencil aria-hidden="true" className="size-3.5" />
                    {t("editMember")}
                  </Button>
                )}
                {hasProfileRoute && (
                  <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
                    <Link href={`/profile?member=${member.id}`}>
                      <UserRound aria-hidden="true" className="size-3.5" />
                      {t("viewProfile")}
                    </Link>
                  </Button>
                )}
              </div>
              {descendantCount > 0 && (
                <Button type="button" variant="ghost" size="sm" onClick={onToggleDescendants} className="h-8 w-full gap-1.5 rounded-xl text-xs text-muted-foreground hover:text-foreground">
                  <GitBranch aria-hidden="true" className="size-3.5" />
                  {workspace(descendantsCollapsed ? "expandDescendants" : "collapseDescendants", { count: descendantCount })}
                </Button>
              )}
              {member.deathYear && (
                <Button asChild variant="outline" size="sm" className="h-8 w-full gap-1.5 rounded-xl border-fuchsia-200 bg-fuchsia-50/50 text-xs text-fuchsia-700 hover:bg-fuchsia-100/60">
                  <Link href="/memorial">
                    <BookHeart aria-hidden="true" className="size-3.5" />
                    {t("viewMemorial")}
                  </Link>
                </Button>
              )}
            </div>

            {/* 1-Click Quick-Add Relative */}
            {onQuickAdd && (
              <div className="space-y-2 rounded-xl border border-border/70 bg-secondary-surface/50 p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <UserPlus aria-hidden="true" className="size-3.5 text-primary" />
                  {t("quickAddTitle")}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {["parent", "partner", "child", "sibling"].map((rel) => (
                    <Button
                      key={rel}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onQuickAdd(member, rel)}
                      className="h-8 justify-start gap-1 rounded-lg bg-white px-2.5 text-[11px] font-semibold hover:border-primary/40 hover:text-primary"
                    >
                      + {t(`quickRelations.${rel}`)}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata Grid */}
            <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-secondary-surface/65 p-3 text-xs">
              {member.uid && (
                <div className="col-span-2 flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{t("uidLabel")}</dt>
                  <dd lang="en" className="font-mono text-[11px] font-semibold text-foreground">
                    {member.uid}
                  </dd>
                </div>
              )}
              {member.birthYear && (
                <div>
                  <dt className="text-muted-foreground">{detailsText("birthYear")}</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {format.number(member.birthYear, { useGrouping: false })}
                  </dd>
                </div>
              )}
              {member.deathYear && (
                <div>
                  <dt className="text-muted-foreground">{detailsText("deathYear")}</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {format.number(member.deathYear, { useGrouping: false })}
                  </dd>
                </div>
              )}
              {member.visibility === "RESTRICTED" && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">{detailsText("visibility")}</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{detailsText("visibilityRestricted")}</dd>
                </div>
              )}
            </dl>

            {member.biography && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {detailsText("biography")}
                </p>
                <p
                  lang={/[\u0980-\u09ff]/.test(member.biography) ? "bn" : "en"}
                  className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/90"
                >
                  {member.biography}
                </p>
              </div>
            )}

            {/* Clickable Confirmed Connections */}
            <div className="space-y-2 border-t border-border/70 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {workspace("confirmedConnections")}
                </h3>
                <span className="rounded-full bg-secondary-surface px-2 py-0.5 text-[11px] font-semibold text-foreground">
                  {format.number(connections.length)}
                </span>
              </div>
              {connections.length ? (
                <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {connections.map(({ id, label }, index) => {
                    const person = members.find((item) => item.id === id);
                    if (!person) return null;
                    const personPortrait = getMemberPortrait(person.id);
                    const inner = (
                      <>
                        <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-primary-soft text-[10px] font-bold text-primary">
                          {personPortrait ? (
                            <Image src={personPortrait} alt={person.name} fill sizes="28px" className="object-cover" />
                          ) : (
                            <span className="flex size-full items-center justify-center">{person.initials}</span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span lang={person.lang} className="block truncate text-xs font-semibold text-foreground">
                            {person.name}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
                        </span>
                        {onSelectMember && (
                          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground/70" />
                        )}
                      </>
                    );

                    return (
                      <li key={`${id}-${index}`}>
                        {onSelectMember ? (
                          <button
                            type="button"
                            onClick={() => onSelectMember(person.id)}
                            className="flex w-full items-center gap-2.5 rounded-xl border border-transparent bg-secondary-surface/65 px-2.5 py-2 transition-colors hover:border-border hover:bg-secondary-surface focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            {inner}
                          </button>
                        ) : (
                          <div className="flex items-center gap-2.5 rounded-xl bg-secondary-surface/65 px-2.5 py-2">
                            {inner}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="rounded-xl bg-secondary-surface/50 px-3 py-2.5 text-xs text-muted-foreground">
                  {workspace("noConnections")}
                </p>
              )}
            </div>
          </CardContent>
        </>
      ) : (
        <CardContent className="p-6 text-center">
          <p className="text-caption text-muted-foreground">{t("noSelection")}</p>
        </CardContent>
      )}
    </Card>
  );
}
