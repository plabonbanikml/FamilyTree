import { BookHeart, GitBranch, Link2, Pencil, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export function MemberDetailsActions({ member, t, workspace, onManageRelationships, canEdit, hasProfileRoute, onEdit, descendantCount, onToggleDescendants, descendantsCollapsed }) {
  return (
    <>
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
          <Button asChild variant="outline" size="sm" className="h-8 w-full gap-1.5 rounded-xl border-fuchsia-200 bg-fuchsia-50/50 text-xs text-fuchsia-700 hover:bg-fuchsia-100/60 dark:border-fuchsia-800/60 dark:bg-fuchsia-950/40 dark:text-fuchsia-300 dark:hover:bg-fuchsia-900/50">
            <Link href="/memorial">
              <BookHeart aria-hidden="true" className="size-3.5" />
              {t("viewMemorial")}
            </Link>
          </Button>
        )}
      </div>
    </>
  );
}
