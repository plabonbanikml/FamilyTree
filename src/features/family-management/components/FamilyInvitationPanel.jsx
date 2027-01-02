"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Lock, Search, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFamilyInvitations } from "@/features/family-management/hooks/useFamilyInvitations";

export function FamilyInvitationPanel({ space, onAction, sessionUserId, onRefresh }) {
  const t = useTranslations("FamilyWorkspace");
  const format = useFormatter();

  const {
    canShowPanel,
    query,
    setQuery,
    results,
    searching,
    searchError,
    transferTargetId,
    setTransferTargetId,
    transferConfirm,
    setTransferConfirm,
    saving,
    invites,
    memberships,
    sendInvite,
    revoke,
    reviewDbMembership,
    transferOwnership,
  } = useFamilyInvitations({ space, onAction, sessionUserId, onRefresh });

  if (!canShowPanel) return null;

  const trimmedQuery = query.trim();

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 className="text-section font-semibold">{t("invites")}</h2>
        <p className="text-caption text-muted-foreground">{t("inviteNoteDb")}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="invite-search">{t("searchMemberLabel")}</Label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="invite-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("searchMemberPlaceholder")}
            autoComplete="off"
            className="pl-9"
          />
        </div>
        {searching && (
          <p role="status" className="text-caption text-muted-foreground">{t("searchingAccounts")}</p>
        )}
        {searchError && (
          <p role="alert" className="text-caption text-destructive">{t("errors.generic")}</p>
        )}
        {!searching && !searchError && trimmedQuery.length >= 2 && results.length === 0 && (
          <p role="status" className="rounded-lg border border-dashed p-3 text-caption text-muted-foreground">
            {t("noMatchingAccounts")}
          </p>
        )}
        {results.length > 0 && (
          <ul className="space-y-2" aria-label={t("searchMemberLabel")}>
            {results.map((candidate) => {
              const details = [candidate.occupation, candidate.location].filter(Boolean).join(" · ");
              return (
                <li
                  key={candidate.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption font-semibold text-primary"
                    >
                      {candidate.initials}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p
                        lang={/[\u0980-\u09ff]/.test(candidate.displayName) ? "bn" : "en"}
                        className="truncate text-nav font-semibold"
                      >
                        {candidate.displayName}
                      </p>
                      <p lang="en" className="truncate text-caption text-muted-foreground">
                        {candidate.emailPreview}
                      </p>
                      {candidate.profilePrivate ? (
                        <p className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                          <Lock aria-hidden="true" className="size-3" />
                          {t("privateProfileBadge")}
                        </p>
                      ) : details ? (
                        <p className="truncate text-caption text-muted-foreground">{details}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {candidate.isActiveMember ? (
                      <Badge variant="secondary">{t("alreadyMember")}</Badge>
                    ) : candidate.hasOpenInvite ? (
                      <Badge variant="outline">{t("inviteAlreadySent")}</Badge>
                    ) : (
                      <Button size="sm" disabled={saving} onClick={() => sendInvite(candidate)}>
                        <UserPlus aria-hidden="true" className="size-4" />
                        {t("sendInvite")}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {invites.length > 0 && (
        <section className="space-y-2 border-t pt-4">
          <h3 className="text-nav font-semibold">{t("sentInvitations")}</h3>
          <div className="space-y-2">
            {invites.map((invite) => (
              <article key={invite.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0 space-y-0.5">
                  <p
                    lang={/[\u0980-\u09ff]/.test(invite.recipientName) ? "bn" : "en"}
                    className="truncate text-nav font-medium"
                  >
                    {invite.recipientName || t("unknown")}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {t(`status.${invite.status}`)} · {t("expires", { date: format.dateTime(new Date(invite.expiresAt), { dateStyle: "medium", timeStyle: "short" }) })}
                  </p>
                </div>
                {invite.status === "open" && (
                  <Button size="sm" variant="ghost" disabled={saving} onClick={() => revoke(invite)}>
                    {t("revoke")}
                  </Button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {memberships.length > 0 && (
        <section className="space-y-2 border-t pt-4">
          <h3 className="text-nav font-semibold">{t("activeMembers")}</h3>
          <div className="space-y-2">
            {memberships.map((member) => (
              <article key={member.accountId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0 space-y-0.5">
                  <p lang={/[\u0980-\u09ff]/.test(member.name || "") ? "bn" : "en"} className="truncate text-nav font-medium">
                    {member.name || t("unknown")}
                  </p>
                  <p className="text-caption text-muted-foreground">{t(`status.${member.status}`)}</p>
                </div>
                {member.canReview && (
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => reviewDbMembership(member.accountId, "REVOKED")}>
                    {t("revokeAccess")}
                  </Button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {space.isDbSpace && space.role === "OWNER" && memberships.length > 0 && (
        <section className="space-y-3 border-t pt-4">
          <h3 className="text-nav font-semibold">{t("transferOwnership")}</h3>
          <p className="text-caption text-muted-foreground">{t("transferOwnershipDesc")}</p>
          <Select value={transferTargetId} onValueChange={(value) => { setTransferTargetId(value); setTransferConfirm(false); }}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t("recipient")} /></SelectTrigger>
            <SelectContent>
              {memberships.map((member) => (
                <SelectItem key={member.accountId} value={member.accountId}>
                  {member.name || t("unknown")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {transferTargetId && (
            transferConfirm ? (
              <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-caption">{t("transferOwnershipConfirm")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => setTransferConfirm(false)}>{t("cancel")}</Button>
                  <Button size="sm" variant="destructive" disabled={saving} onClick={transferOwnership}>{t("transferOwnershipButton")}</Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="outline" disabled={saving} onClick={() => setTransferConfirm(true)}>
                {t("transferOwnershipButton")}
              </Button>
            )
          )}
        </section>
      )}
    </section>
  );
}
