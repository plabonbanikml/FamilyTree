"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePersonReviewPanel } from "@/features/family-tree/hooks/usePersonReviewPanel";

function PersonRecord({ person }) {
  const t = useTranslations("FamilyWorkspace");
  const format = useFormatter();
  return (
    <span className="block min-w-0 text-left whitespace-normal [overflow-wrap:anywhere]">
      <bdi lang={person.lang}>{person.name}</bdi>
      {person.birthYear && <> · {format.number(person.birthYear, { useGrouping: false })}</>}
      {person.linked && <> · {t("accountLinked")}</>}
      <span className="block text-caption text-muted-foreground">
        {t("recordId")} <bdi lang="en">{person.id}</bdi>
      </span>
    </span>
  );
}

function MergeCandidate({ candidate, selected, disabled, onMerge }) {
  const t = useTranslations("FamilyWorkspace");
  const real = useTranslations("RealFamilyTree");
  const source = candidate.linked ? selected : candidate;
  const target = candidate.linked ? candidate : selected;
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <PersonRecord person={candidate} />
      {source.linked ? (
        <p className="text-caption text-muted-foreground">{t("linkedMergeBlocked")}</p>
      ) : (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={disabled}>
              {t(candidate.linked ? "mergeIntoCandidate" : "mergeIntoSelected")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle>{t("reviewMerge")}</AlertDialogTitle>
              <AlertDialogDescription>{t("mergeExplanation")}</AlertDialogDescription>
            </AlertDialogHeader>
            <dl className="space-y-3">
              <div><dt className="font-semibold">{t("keepRecord")}</dt><dd><PersonRecord person={target} /></dd></div>
              <div><dt className="font-semibold">{t("hideRecord")}</dt><dd><PersonRecord person={source} /></dd></div>
            </dl>
            <p className="text-caption text-muted-foreground">{real("undoMergeHint")}</p>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction disabled={disabled} onClick={() => onMerge(source, target)}>
                {real("mergePeople")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

export function PersonReviewPanel({ space, onAction, onRefresh, sessionUserId = null, sessionUserName = null }) {
  const t = useTranslations("FamilyWorkspace");
  const real = useTranslations("RealFamilyTree");
  const format = useFormatter();

  const {
    personId,
    setPersonId,
    accountId,
    setAccountId,
    saving,
    checkingDuplicates,
    canReviewDb,
    personName,
    accountName,
    drafts,
    selectedTarget,
    visibleDuplicates,
    mergeList,
    claimAccounts,
    claims,
    canRequestClaim,
    claimPeople,
    reloadReversibleMerges,
    selectDuplicateTarget,
    checkDuplicates,
    mergeDuplicate,
    undoMerge,
    publishDraft,
    requestConnection,
    reviewConnection,
  } = usePersonReviewPanel({ space, t, onAction, onRefresh, sessionUserId, sessionUserName });

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-section font-semibold">{t("personReviews")}</h2>
      <p className="text-caption text-muted-foreground">
        {space.isDbSpace ? (drafts.length ? t("publishHint") : real("noDrafts")) : t("draftHint")}
      </p>
      {drafts.map((person) => (
        <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <span lang={person.lang}>{person.name}</span>
          <Button variant="outline" size="sm" disabled={saving || (space.isDbSpace && !canReviewDb)} onClick={() => publishDraft(person)}>
            {space.isDbSpace ? real("publish") : t("simulatePublish")}
          </Button>
        </div>
      ))}
      <details>
        <summary className="cursor-pointer py-3 font-medium">{t("claimTitle")}</summary>
        {(canRequestClaim || canReviewDb) && (
          <p className="mb-3 text-caption text-muted-foreground">
            {space.isDbSpace ? real(canRequestClaim ? "claimHint" : "claimsHint") : t("claimHint")}
          </p>
        )}
        {space.isDbSpace && !canReviewDb && space.myLinkedPersonId && (
          <p className="text-caption text-muted-foreground">{real("claimStatus.CONFIRMED")}</p>
        )}
        {canRequestClaim && (
          <form className="grid gap-3 md:grid-cols-2" onSubmit={requestConnection}>
            <div className="space-y-2">
              <Label htmlFor="claim-person">{t("choosePerson")}</Label>
              <Select value={personId} onValueChange={setPersonId}>
                <SelectTrigger id="claim-person" className="w-full"><SelectValue placeholder={t("choosePerson")} /></SelectTrigger>
                <SelectContent>
                  {claimPeople.map((person) => (
                    <SelectItem key={person.id} value={person.id}><span lang={person.lang}>{person.name}</span></SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="claim-account">{t("activeAccount")}</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger id="claim-account" className="w-full"><SelectValue placeholder={t("activeAccount")} /></SelectTrigger>
                <SelectContent>
                  {claimAccounts.map((member) => (
                    <SelectItem key={member.accountId} value={member.accountId}>{accountName(member.accountId)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button disabled={saving || !personId || !accountId} type="submit">{t("requestClaim")}</Button>
          </form>
        )}
        <div className="mt-4 space-y-2">
          {claims.map((claim) => (
            <div key={claim.id} className="space-y-2 rounded-lg border p-3">
              <p className="text-caption">
                <bdi lang={claim.person?.lang}>{claim.person?.name || personName(claim.personId)}</bdi> —{" "}
                <bdi>{claim.user?.displayName || accountName(claim.accountId)}</bdi> · {t(`status.${claim.status}`)}
              </p>
              {claim.status === "pending" && (!space.isDbSpace || (canReviewDb && claim.accountId !== sessionUserId)) && (
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" disabled={saving} onClick={() => reviewConnection(claim, "confirmed")}>
                    {t(space.isDbSpace ? "approve" : "simulateClaimConsent")}
                  </Button>
                  <Button variant="ghost" size="sm" disabled={saving} onClick={() => reviewConnection(claim, "declined")}>{t("decline")}</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </details>
      {canReviewDb && (
        <details>
          <summary className="cursor-pointer py-3 font-medium">{t("duplicateReviewTitle")}</summary>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="duplicate-target">{t("choosePerson")}</Label>
              <Select value={selectedTarget?.id || ""} onValueChange={selectDuplicateTarget} disabled={saving}>
                <SelectTrigger id="duplicate-target" className="min-h-11 w-full data-[size=default]:h-auto">
                  <SelectValue placeholder={t("choosePerson")} />
                </SelectTrigger>
                <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)]">
                  {space.persons.filter((person) => !person.draft).map((person) => (
                    <SelectItem key={person.id} value={person.id} textValue={person.name}>
                      <PersonRecord person={person} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" loading={checkingDuplicates} disabled={saving || !selectedTarget} onClick={checkDuplicates}>
              {t("checkDuplicates")}
            </Button>
            {visibleDuplicates?.length === 0 && (
              <p role="status" className="text-caption text-muted-foreground">{t("noDuplicatesFound")}</p>
            )}
            {visibleDuplicates?.map((candidate) => (
              <MergeCandidate key={candidate.id} candidate={candidate} selected={selectedTarget} disabled={saving} onMerge={mergeDuplicate} />
            ))}
            {mergeList?.failed && (
              <Button variant="outline" size="sm" onClick={reloadReversibleMerges}>{t("retryMerges")}</Button>
            )}
            {mergeList?.merges?.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-medium">{t("reversibleMerges")}</h3>
                {mergeList.merges.map((merge) => (
                  <div key={merge.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0 space-y-1 text-caption">
                      <p>{t("hideRecord")}</p>
                      <PersonRecord person={merge.source} />
                      <p>{t("keepRecord")}</p>
                      <PersonRecord person={merge.target} />
                      <time className="text-muted-foreground" dateTime={merge.createdAt}>
                        {format.dateTime(new Date(merge.createdAt), { dateStyle: "short", timeStyle: "short" })}
                      </time>
                    </div>
                    <Button variant="outline" size="sm" disabled={saving || checkingDuplicates} onClick={() => undoMerge(merge)}>
                      {t("undoMerge")}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </details>
      )}
      {(!space.isDbSpace || canReviewDb) && (
        <details>
          <summary className="cursor-pointer py-3 font-medium">{t("history")}</summary>
          <p className="text-caption text-muted-foreground">
            {space.isDbSpace ? t(space.audit.length ? "recentTreeHistory" : "emptyTreeHistory") : t("historyHint")}
          </p>
          <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
            {space.audit.slice().reverse().map((entry) => (
              <li key={entry.id} className="border-b py-2 text-caption">
                <span>{t(`events.${entry.action}`)}</span>
                <time className="ml-2 text-muted-foreground" dateTime={entry.time}>
                  {format.dateTime(new Date(entry.time), { dateStyle: "short", timeStyle: "short" })}
                </time>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
