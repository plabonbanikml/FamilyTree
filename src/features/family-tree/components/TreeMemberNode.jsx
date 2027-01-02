"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { getGenerationTheme, getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";

export function TreeMemberNode({
  member,
  roleKey: precomputedRoleKey,
  members,
  position,
  generationIndex,
  selected,
  selfId,
  onKinshipPath,
  dimmed,
  hiddenCount,
  onSelect,
}) {
  const t = useTranslations("FamilyTree");
  const workspace = useTranslations("FamilyWorkspace");
  const portrait = getMemberPortrait(member.id, member.customPhoto);
  const theme = getGenerationTheme(generationIndex);
  const isSelf = selfId && member.id === selfId;
  const roleKey = precomputedRoleKey ?? getSmartRoleKey(member, members, selfId);
  const roleLabel = t.has(`roles.${roleKey}`) ? t(`roles.${roleKey}`) : t("roles.relative");

  return (
    <button
      type="button"
      aria-label={
        hiddenCount > 0
          ? workspace("selectCollapsedMember", { name: member.name, count: hiddenCount })
          : t("selectMember", { name: member.name })
      }
      aria-pressed={selected}
      onClick={() => onSelect(member.id)}
      className={`group absolute flex h-[108px] w-[176px] flex-col items-center justify-center overflow-visible rounded-2xl border bg-card px-3 pt-2.5 pb-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        onKinshipPath
          ? "z-10 border-amber-500 shadow-md ring-4 ring-amber-400/25"
          : selected
            ? "z-10 border-primary shadow-md ring-4 ring-primary/15"
            : "border-border/85 shadow-xs hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
      } ${dimmed ? "opacity-45" : "opacity-100"}`}
      style={{ left: position.x - 88, top: position.y - 54 }}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${
          onKinshipPath ? "bg-amber-500" : selected ? "bg-primary" : theme.accent
        }`}
      />

      <div className={`relative size-11 shrink-0 overflow-hidden rounded-full ring-2 ${selected ? "ring-primary" : theme.ring}`}>
        {portrait ? (
          <Image src={portrait} alt={member.name} fill sizes="44px" className="object-cover" unoptimized={portrait.startsWith("data:") || portrait.startsWith("/api/")} />
        ) : (
          <span className={`flex size-full items-center justify-center text-xs font-bold ${theme.avatarBg}`}>
            {member.initials}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex max-w-full items-center justify-center gap-1">
        <span lang={member.lang || "en"} className="truncate text-[13px] font-semibold leading-tight text-foreground">
          {member.name}
        </span>
        {isSelf && (
          <span className="shrink-0 rounded-full bg-primary-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
            {t("youBadge")}
          </span>
        )}
      </div>

      <span className="mt-0.5 max-w-full truncate text-[11px] font-medium text-muted-foreground">
        {roleLabel}
        {member.deathYear
          ? ` · ${member.birthYear ? `${member.birthYear}–` : ""}${member.deathYear}`
          : member.isDeceased
            ? ` · ${t("deceasedLabel")}`
            : ""}
      </span>

      {hiddenCount > 0 && (
        <span className="absolute -bottom-3 rounded-full border border-primary/20 bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-xs">
          {workspace("hiddenPeople", { count: hiddenCount })}
        </span>
      )}
    </button>
  );
}
