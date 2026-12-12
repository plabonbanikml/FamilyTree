"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Plus, Search, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const makeId = (prefix) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 9)}`;

const INITIAL_GROUPS = [
  {
    id: "grp-1",
    name: "Friday Dinner Group",
    members: 8,
    unread: 2,
    avatar: "/images/editorial/birthday-candles.jpg",
    lastMessage: "Who is bringing sweets for Friday's dinner at Dadi's house?",
  },
  {
    id: "grp-2",
    name: "Cousins Weekend Plan",
    members: 6,
    unread: 0,
    avatar: "/images/editorial/beach-family.jpg",
    lastMessage: "Let's finalize the Sylhet trip dates by Saturday.",
  },
  {
    id: "grp-3",
    name: "Grandmother Care Team",
    members: 4,
    unread: 1,
    avatar: "/images/scenes/care.jpg",
    lastMessage: "Evening medicine confirmed for today.",
  },
  {
    id: "grp-4",
    name: "Eid Festival Committee",
    members: 11,
    unread: 0,
    avatar: "/images/editorial/festival-lights.jpg",
    lastMessage: "Rooftop lights and tea setup ready!",
  },
];

export function GroupsDirectoryPage() {
  const t = useTranslations("Messaging");
  const [groups, setGroups] = useState(INITIAL_GROUPS);
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(q));
  }, [groups, query]);

  function handleCreate(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const next = {
      id: makeId("grp"),
      name: name.trim(),
      members: 2,
      unread: 0,
      avatar: "/images/editorial/multigen-garden.avif",
      lastMessage: t("living.groupsCreate.createdMessage"),
    };
    setGroups((all) => [next, ...all]);
    setName("");
    setCreateOpen(false);
    toast.success(t("living.groupsCreate.createdToast"));
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild size="icon" variant="outline" className="size-9 rounded-xl">
            <Link href="/messages?demo=1" aria-label={t("living.directory.backToMessages")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-page font-bold">{t("living.directory.groupsTitle")}</h1>
            <p className="text-caption text-muted-foreground">
              {t("living.directory.groupsSubtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          className="rounded-xl"
          onClick={() => setCreateOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("living.groupsCreate.createButton")}
        </Button>
      </header>

      <label className="relative block sm:w-72">
        <Search
          aria-hidden="true"
          className="absolute left-3 top-2.5 size-4 text-muted-foreground"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("living.directory.searchGroups")}
          className="h-9 rounded-full bg-surface pl-9 text-caption"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((grp) => (
          <article
            key={grp.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-md"
          >
            <div className="relative h-28 w-full bg-muted">
              <Image
                src={grp.avatar}
                alt={grp.name}
                fill
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover"
              />
              {grp.unread > 0 && (
                <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-timestamp font-semibold text-primary-foreground shadow-xs">
                  {grp.unread}
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <h2 className="text-card-heading font-semibold text-foreground">
                  {grp.name}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-timestamp text-muted-foreground">
                  <Users aria-hidden="true" className="size-3.5" />
                  {t("living.directory.membersCount", { count: grp.members })}
                </p>
                <p className="mt-2 line-clamp-2 text-caption text-muted-foreground">
                  {grp.lastMessage}
                </p>
              </div>

              <Button asChild size="sm" variant="outline" className="mt-4 w-full rounded-xl">
                <Link href="/messages?demo=1">
                  {t("living.directory.openGroup")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("living.groupsCreate.title")}</DialogTitle>
            <DialogDescription>{t("living.groupsCreate.desc")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="block text-caption font-medium">
              {t("living.groupsCreate.nameLabel")}
              <Input
                className="mt-1.5"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("living.groupsCreate.namePlaceholder")}
                required
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t("living.cancel")}
              </Button>
              <Button type="submit">{t("living.groupsCreate.createButton")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
