import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFormatter } from "next-intl";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { FAMILY_MEMBERS } from "@/mocks/familyTree";

export function MemberDetails({ memberId, members, onEdit, onManageRelationships, canEdit = true, showProfileLink = false, hideHeading = false, descendantCount = 0, descendantsCollapsed = false, onToggleDescendants }) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const detailsText = useTranslations("RealFamilyTree");
  const format = useFormatter();
  const member = members.find((item) => item.id === memberId);
  const generationIndex = member ? [...new Set(members.map((item) => item.generation))].sort((a, b) => a - b).indexOf(member.generation) + 1 : 0;
  const hasKnownGeneration = member && (member.parentIds.length > 0 || members.some((person) => person.parentIds.includes(member.id)));
  const connections = member ? [
    ...member.parentIds.map((id) => ({ id, label: workspace(`connectionLabels.${member.parentLinkTypes?.[id] || "parent"}`) })),
    ...members.filter((person) => person.parentIds.includes(member.id)).map((person) => ({ id: person.id, label: workspace("connectionLabels.child") })),
    ...member.spouseIds.map((id) => ({ id, label: workspace("connectionLabels.partner") })),
    ...member.relationLinks.map((link) => ({ id: link.memberId, label: workspace(`connectionLabels.${link.type}`) })),
    ...members.flatMap((person) => person.relationLinks.filter((link) => link.memberId === member.id).map((link) => ({ id: person.id, label: workspace(`connectionLabels.${link.type === "guardian" ? "protectedByGuardian" : link.type === "stepParent" ? "protectedByStepParent" : link.type}`) }))),
  ] : [];

  return (
    <Card className="min-w-0 border bg-surface shadow-none">
      <CardContent className="space-y-4">
        {!hideHeading && <h2 className="text-section font-semibold">{t("detailsTitle")}</h2>}
        {member ? (
          <>
            <div className="flex items-center gap-3">
              <Avatar aria-hidden="true" className="size-12">
                <AvatarFallback className="bg-primary-soft font-semibold text-primary">{member.initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p lang={member.lang || "en"} className="text-nav font-semibold">{member.name}</p>
                {member.uid && <p lang="en" className="text-caption text-muted-foreground">{member.uid}</p>}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <Button type="button" onClick={onManageRelationships}>{workspace("manageRelationships")}</Button>
              {canEdit && <Button type="button" variant="outline" onClick={() => onEdit(member)}>{t("editMember")}</Button>}
              {descendantCount > 0 && <Button type="button" variant="outline" onClick={onToggleDescendants}>{workspace(descendantsCollapsed ? "expandDescendants" : "collapseDescendants", { count: descendantCount })}</Button>}
              {(showProfileLink || FAMILY_MEMBERS.some((person) => person.id === member.id && person.name === member.name)) && <Button asChild variant="outline"><Link href={`/profile?member=${member.id}`}>{t("viewProfile")}</Link></Button>}
            </div>
            <dl className="space-y-3 border-t pt-4 text-nav">
              {member.uid && <div><dt className="text-caption text-muted-foreground">{t("uidLabel")}</dt><dd lang="en" className="font-medium">{member.uid}</dd></div>}
              <div><dt className="text-caption text-muted-foreground">{t("generationLabel")}</dt><dd className="font-medium">{hasKnownGeneration ? t("generationValue", { count: generationIndex }) : workspace("generationUnknown")}</dd></div>
              <div><dt className="text-caption text-muted-foreground">{t("roleLabel")}</dt><dd className="font-medium">{t(`roles.${member.roleKey}`)}</dd></div>
              {member.birthYear && <div><dt className="text-caption text-muted-foreground">{detailsText("birthYear")}</dt><dd>{format.number(member.birthYear, { useGrouping: false })}</dd></div>}
              {member.deathYear && <div><dt className="text-caption text-muted-foreground">{detailsText("deathYear")}</dt><dd>{format.number(member.deathYear, { useGrouping: false })}</dd></div>}
              {member.biography && <div><dt className="text-caption text-muted-foreground">{detailsText("biography")}</dt><dd lang={/[\u0980-\u09ff]/.test(member.biography) ? "bn" : "en"} className="whitespace-pre-wrap break-words">{member.biography}</dd></div>}
              {member.visibility === "RESTRICTED" && <div><dt className="text-caption text-muted-foreground">{detailsText("visibility")}</dt><dd>{detailsText("visibilityRestricted")}</dd></div>}
            </dl>
          <p className="text-caption text-muted-foreground">{workspace("scopeNote")}</p>
          <div className="space-y-2 border-t pt-4"><h3 className="text-nav font-semibold">{workspace("confirmedConnections")}</h3>{connections.length ? <ul className="max-h-52 space-y-1 overflow-y-auto">{connections.map(({ id, label }, index) => {
              const person = members.find((item) => item.id === id);
              return person && <li key={`${id}-${index}`} className="flex justify-between gap-2 rounded-md bg-secondary-surface px-3 py-2 text-caption"><span>{label}</span><span lang={person.lang} className="text-right font-medium">{person.name}</span></li>;
            })}</ul> : <p className="text-caption text-muted-foreground">{workspace("noConnections")}</p>}</div>
          </>
        ) : <p className="text-caption text-muted-foreground">{t("noSelection")}</p>}
      </CardContent>
    </Card>
  );
}

