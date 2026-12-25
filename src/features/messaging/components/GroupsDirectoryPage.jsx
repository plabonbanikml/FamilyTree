"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Plus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { useGroupsDirectory } from "@/features/messaging/hooks/useGroupsDirectory";
import { CreateGroupDialog } from "@/features/messaging/components/CreateGroupDialog";

export function GroupsDirectoryPage() {
  const t = useTranslations("Messaging");
  const format = useFormatter();
  const dir = useGroupsDirectory();

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            asChild
            size="icon"
            variant="outline"
            className="size-9 rounded-xl"
          >
            <Link href="/messages" aria-label={t("living.directory.backToMessages")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-page font-bold text-foreground">
              {t("living.directory.groupsTitle")}
            </h1>
            <p className="text-caption text-muted-foreground">
              {t("living.directory.groupsSubtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          disabled={!dir.hasSelectableMembers}
          className="rounded-xl"
          onClick={() => dir.setCreateOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("living.groupsCreate.createButton")}
        </Button>
      </header>

      {dir.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-caption text-destructive"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {t("living.loadError")}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={dir.loadGroups}>
            <RefreshCw aria-hidden="true" className="size-3.5" />
            {t("living.retry")}
          </Button>
        </div>
      )}

      <label className="relative block sm:w-72">
        <Search
          aria-hidden="true"
          className="absolute left-3 top-2.5 size-4 text-muted-foreground"
        />
        <Input
          value={dir.query}
          onChange={(e) => dir.setQuery(e.target.value)}
          placeholder={t("living.directory.searchGroups")}
          className="h-9 rounded-full bg-surface pl-9 text-caption"
        />
      </label>

      {dir.effectiveLoading && dir.groups.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border bg-card"
            />
          ))}
        </div>
      ) : dir.filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Users aria-hidden="true" className="mx-auto size-8 text-muted-foreground/60" />
          <p className="mt-2 text-caption text-muted-foreground">
            {dir.groups.length > 0
              ? t("noMatches")
              : t("living.groupsCreate.emptyHint")}
          </p>
          {dir.hasSelectableMembers && (
            <Button
              type="button"
              size="sm"
              className="mt-4 rounded-xl"
              onClick={() => dir.setCreateOpen(true)}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t("living.groupsCreate.createButton")}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dir.filtered.map((grp) => {
            const lastMsg = grp.lastMessage;
            const previewText = lastMsg?.deletedAt
              ? t("messageDeleted")
              : lastMsg?.body || grp.space?.name || "";
            return (
              <article
                key={grp.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="relative flex h-24 items-center justify-between bg-gradient-to-br from-primary-soft/80 via-card to-brand-accent-soft/50 px-4">
                  <MemberAvatar
                    person={{ name: grp.title || t("groups") }}
                    className="size-12 rounded-xl border border-card shadow-xs"
                    sizes="48px"
                  />
                  {grp.unreadCount > 0 && (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-timestamp font-semibold text-primary-foreground shadow-xs">
                      {format.number(grp.unreadCount)}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h2 className="text-card-heading font-semibold text-foreground">
                      {grp.title}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-timestamp text-muted-foreground">
                      <Users aria-hidden="true" className="size-3.5" />
                      {t("living.directory.membersCount", {
                        count: format.number((grp.participants || []).length),
                      })}
                    </p>
                    {previewText && (
                      <p className="mt-2 line-clamp-2 text-caption text-muted-foreground">
                        {previewText}
                      </p>
                    )}
                  </div>

                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="mt-4 w-full rounded-xl"
                  >
                    <Link href={`/messages?thread=${encodeURIComponent(grp.id)}`}>
                      {t("living.directory.openGroup")}
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <CreateGroupDialog
        open={dir.createOpen}
        onOpenChange={dir.setCreateOpen}
        spaces={dir.spaces}
        creating={dir.creating}
        onSubmit={dir.handleCreate}
      />
    </main>
  );
}
