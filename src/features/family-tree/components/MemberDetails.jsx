import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";

export function MemberDetails({ memberId, members, onEdit }) {
  const t = useTranslations("FamilyTree");
  const member = members.find((item) => item.id === memberId);
  const generationIndex = member ? [...new Set(members.map((item) => item.generation))].sort((a, b) => a - b).indexOf(member.generation) + 1 : 0;

  return (
    <Card className="min-w-0 border bg-surface shadow-none">
      <CardContent className="space-y-4">
        <h2 className="text-section font-semibold">{t("detailsTitle")}</h2>
        {member ? (
          <>
            <div className="flex items-center gap-3">
              <Avatar aria-hidden="true" className="size-12">
                <AvatarFallback className="bg-primary-soft font-semibold text-primary">{member.initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p lang="en" className="text-nav font-semibold">{member.name}</p>
                <p lang="en" className="text-caption text-muted-foreground">{member.uid}</p>
              </div>
            </div>
            <dl className="space-y-3 border-t pt-4 text-nav">
              <div><dt className="text-caption text-muted-foreground">{t("uidLabel")}</dt><dd lang="en" className="font-medium">{member.uid}</dd></div>
              <div><dt className="text-caption text-muted-foreground">{t("generationLabel")}</dt><dd className="font-medium">{t("generationValue", { count: generationIndex })}</dd></div>
              <div><dt className="text-caption text-muted-foreground">{t("roleLabel")}</dt><dd className="font-medium">{t(`roles.${member.roleKey}`)}</dd></div>
            </dl>
          <p className="text-caption text-muted-foreground">{t("familyNote")}</p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            <Button type="button" variant="outline" onClick={() => onEdit(member)}>{t("editMember")}</Button>
            <Button asChild variant="outline"><Link href={`/profile?member=${member.id}`}>{t("viewProfile")}</Link></Button>
          </div>
          </>
        ) : <p className="text-caption text-muted-foreground">{t("noSelection")}</p>}
      </CardContent>
    </Card>
  );
}

