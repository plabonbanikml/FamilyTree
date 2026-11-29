"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { FAMILY_MEMBERS } from "@/mocks/familyTree";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MemberList({ selectedId, onSelect }) {
  const t = useTranslations("FamilyTree");
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase();
  const visible = FAMILY_MEMBERS.filter((member) =>
    member.name.toLocaleLowerCase().includes(normalized) || member.uid.toLocaleLowerCase().includes(normalized)
  );

  return (
    <Card className="min-w-0 border bg-surface shadow-none">
      <CardContent className="space-y-4 px-4">
        <div>
          <h2 className="text-section font-semibold">{t("membersTitle")}</h2>
          <p className="mt-1 text-caption text-muted-foreground">{t("memberCount", { count: FAMILY_MEMBERS.length })}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="family-member-search" className="sr-only">{t("searchLabel")}</Label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 size-5 text-muted-foreground" />
            <Input id="family-member-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} className="pl-10" />
          </div>
        </div>
        <div className="max-h-[27rem] space-y-1 overflow-y-auto">
          {visible.length ? visible.map((member) => (
            <button key={member.id} type="button" onClick={() => onSelect(member.id)} aria-pressed={selectedId === member.id}
              className={`flex min-h-14 w-full items-center gap-3 rounded-md px-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring ${selectedId === member.id ? "bg-primary-soft text-primary" : "hover:bg-accent"}`}>
              <Avatar aria-hidden="true" className="size-9">
                <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">{member.initials}</AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span lang="en" className="block text-nav font-semibold">{member.name}</span>
                <span lang="en" className="block text-timestamp text-muted-foreground">{member.uid}</span>
              </span>
            </button>
          )) : <p role="status" className="py-4 text-caption text-muted-foreground">{t("noMatches")}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
