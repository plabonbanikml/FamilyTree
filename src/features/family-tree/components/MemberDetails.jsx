import Image from "next/image";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ArrowRight, Compass, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getGenerationTheme, getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";
import { useFamilyTreeKinship } from "@/features/family-tree/hooks/useFamilyTreeWorkspace";
import { MemberDetailsActions } from "@/features/family-tree/components/MemberDetailsActions";
import { MemberDetailsFacts } from "@/features/family-tree/components/MemberDetailsFacts";
import { MemberDetailsConnections } from "@/features/family-tree/components/MemberDetailsConnections";

export function MemberDetails({
  memberId,
  members,
  selfId = null,
  onEdit,
  onManageRelationships,
  onSelectMember,
  onQuickAdd,
  highlightedPathIds = [],
  onHighlightPath,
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
  const hasProfileRoute = Boolean(member && showProfileLink);

  const { compareFromId, setCompareFromOverride, kinship, isPathHighlighted } =
    useFamilyTreeKinship(member, members, selfId, highlightedPathIds);
  // Radix mounts hidden options even while closed. Keep the current label
  // available without rendering a second copy of a large tree in the dropdown.
  const [compareOpen, setCompareOpen] = useState(false);
  const compareOptions = compareOpen || members.length <= 150
    ? members
    : members.filter((person) => person.id === compareFromId);
  const kinshipRoleLabel =
    kinship?.roleKey && t.has(`roles.${kinship.roleKey}`) ? t(`roles.${kinship.roleKey}`) : t("roles.relative");
  const kinshipLineageLabel =
    kinship?.lineage && t.has(`kinshipLineages.${kinship.lineage}`)
      ? t(`kinshipLineages.${kinship.lineage}`)
      : t("kinshipLineages.extended");

  return (
    <Card className="min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-xs">
      {member ? (
        <>
          {/* Soft Heirloom Header Banner */}
          <div className="border-b border-border/60 bg-gradient-to-br from-primary-soft/65 via-surface to-secondary-surface/80 px-5 pt-5 pb-4">
            {!hideHeading && (
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("detailsTitle")}
              </p>
            )}
            <div className="flex items-center gap-3.5">
              <div className={`relative size-14 shrink-0 overflow-hidden rounded-2xl ring-2 shadow-xs ${theme.ring}`}>
                {portrait ? (
                  <Image src={portrait} alt={member.name} fill sizes="56px" className="object-cover" unoptimized={portrait.startsWith("data:") || portrait.startsWith("/api/")} />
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
                    <span className="rounded-full bg-card/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border/70">
                      {t("generationValue", { count: generationIndex })}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <CardContent className="space-y-4 p-5">
            <MemberDetailsActions
              member={member}
              t={t}
              workspace={workspace}
              onManageRelationships={onManageRelationships}
              canEdit={canEdit}
              hasProfileRoute={hasProfileRoute}
              onEdit={onEdit}
              descendantCount={descendantCount}
              onToggleDescendants={onToggleDescendants}
              descendantsCollapsed={descendantsCollapsed}
            />

            {/* Smart South Asian / Bengali Relationship Calculator */}
            {members.length > 1 && kinship && (
              <div className="space-y-2.5 rounded-xl border border-primary/20 bg-gradient-to-br from-primary-soft/40 via-card to-secondary-surface/75 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                    <Compass aria-hidden="true" className="size-3.5" />
                    {t("kinshipTitle")}
                  </p>
                  {kinship.connected && kinship.stepsCount > 0 && (
                    <span className="rounded-full bg-card/90 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground ring-1 ring-border/70">
                      {t("kinshipSteps", { count: kinship.stepsCount })}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                    {t("kinshipCompareLabel")}
                  </span>
                  <Select value={compareFromId} onValueChange={setCompareFromOverride} onOpenChange={setCompareOpen}>
                    <SelectTrigger
                      aria-label={t("kinshipCompareLabel")}
                      className="h-7 min-w-0 flex-1 rounded-lg border-border/80 bg-card px-2 text-xs font-medium shadow-none"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {compareOptions.map((person) => (
                        <SelectItem key={person.id} value={person.id}>
                          <span lang={person.lang || "en"}>
                            {person.name}
                            {person.id === selfId ? ` (${t("youBadge")})` : ""}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {kinship.connected ? (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-card/90 px-2.5 py-2 ring-1 ring-border/60">
                      <span className="text-xs font-bold text-primary">{kinshipRoleLabel}</span>
                      {kinship.lineage !== "self" && (
                        <span
                          className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            kinship.lineage === "maternal"
                              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-800/70"
                              : kinship.lineage === "paternal"
                                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-800/70"
                                : "bg-secondary-surface text-muted-foreground"
                          }`}
                        >
                          {kinshipLineageLabel}
                        </span>
                      )}
                    </div>

                    {kinship.pathSteps.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1 text-[11px] leading-snug">
                        {kinship.pathSteps.map((step, idx) => (
                          <span key={`${step.id}-${idx}`} className="inline-flex items-center gap-1">
                            {idx > 0 && <ArrowRight aria-hidden="true" className="size-3 text-muted-foreground/70" />}
                            {onSelectMember ? (
                              <button
                                type="button"
                                onClick={() => onSelectMember(step.id)}
                                className={`rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                                  step.id === member.id
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "bg-card/80 text-foreground/85 hover:bg-primary-soft/60 hover:text-primary"
                                }`}
                              >
                                {step.name}
                              </button>
                            ) : (
                              <span className="rounded-md bg-card/80 px-1.5 py-0.5 font-medium text-foreground/85">
                                {step.name}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {onHighlightPath && kinship.pathIds.length > 1 && (
                      <Button
                        type="button"
                        variant={isPathHighlighted ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => onHighlightPath(isPathHighlighted ? [] : kinship.pathIds)}
                        className="h-7 w-full gap-1.5 rounded-lg bg-card text-[11px] font-semibold hover:border-primary/40 hover:text-primary"
                      >
                        <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
                        {isPathHighlighted ? t("kinshipClearPath") : t("kinshipHighlightPath")}
                      </Button>
                    )}
                  </>
                ) : (
                  <p className="rounded-lg bg-card/80 px-2.5 py-2 text-[11px] text-muted-foreground">
                    {t("kinshipNotConnected")}
                  </p>
                )}
              </div>
            )}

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
                      className="h-8 justify-start gap-1 rounded-lg bg-card px-2.5 text-[11px] font-semibold hover:border-primary/40 hover:text-primary"
                    >
                      + {t(`quickRelations.${rel}`)}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <MemberDetailsFacts member={member} t={t} detailsText={detailsText} format={format} />

            <MemberDetailsConnections
              workspace={workspace}
              format={format}
              connections={connections}
              members={members}
              onSelectMember={onSelectMember}
            />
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
