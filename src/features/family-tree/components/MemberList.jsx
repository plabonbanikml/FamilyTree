"use client";

import Image from "next/image";
import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getMemberPortrait, getSmartRoleKey } from "@/features/family-tree/utils/memberPortraits";

export function MemberList({ members, roleKeyMap, selectedId, selfId = null, onSelect }) {
  const t = useTranslations("FamilyTree");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(50);
  const normalized = query.trim().toLocaleLowerCase();
  const visible = members.filter(
    (member) =>
      member.name.toLocaleLowerCase().includes(normalized) ||
      member.uid.toLocaleLowerCase().includes(normalized),
  );

  return (
    <Card className="min-w-0 rounded-2xl border border-border/80 bg-surface shadow-xs">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-section font-semibold">{t("membersTitle")}</h2>
            <p className="mt-0.5 text-caption text-muted-foreground">{t("memberCount", { count: members.length })}</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Label htmlFor="family-member-search" className="sr-only">
              {t("searchLabel")}
            </Label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="family-member-search"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(50);
              }}
              placeholder={t("searchPlaceholder")}
              className="h-9 rounded-xl pl-9 text-xs"
            />
          </div>
        </div>

        <div className="grid max-h-[30rem] gap-2 overflow-y-auto sm:grid-cols-2">
          {visible.length ? (
            visible.slice(0, visibleCount).map((member) => {
              const portrait = getMemberPortrait(member.id, member.customPhoto);
              const active = selectedId === member.id;
              const roleKey = roleKeyMap?.get(member.id) ?? getSmartRoleKey(member, members, selfId);
              const roleLabel = t.has(`roles.${roleKey}`) ? t(`roles.${roleKey}`) : t("roles.relative");
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onSelect(member.id)}
                  aria-pressed={active}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-ring ${
                    active
                      ? "border-primary bg-primary-soft/60 shadow-2xs"
                      : "border-border/75 bg-white hover:border-primary/40 hover:bg-secondary-surface/50"
                  }`}
                >
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-primary-soft text-xs font-bold text-primary ring-2 ring-border/70">
                    {portrait ? (
                      <Image src={portrait} alt={member.name} fill sizes="44px" className="object-cover" unoptimized={portrait.startsWith("data:") || portrait.startsWith("/api/")} />
                    ) : (
                      <span className="flex size-full items-center justify-center">{member.initials}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span lang={member.lang || "en"} className="block truncate text-sm font-semibold text-foreground">
                      {member.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {roleLabel}
                    </span>
                    {member.uid && (
                      <span lang="en" className="block truncate font-mono text-[10px] text-muted-foreground/80">
                        {member.uid}
                      </span>
                    )}
                  </span>
                </button>
              );
            })
          ) : (
            <p role="status" className="col-span-full py-6 text-center text-caption text-muted-foreground">
              {t("noMatches")}
            </p>
          )}
        </div>

        {visible.length > visibleCount && (
          <Button type="button" variant="outline" className="w-full rounded-xl" onClick={() => setVisibleCount((count) => count + 50)}>
            {t("showMoreMembers", { remaining: visible.length - visibleCount })}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
