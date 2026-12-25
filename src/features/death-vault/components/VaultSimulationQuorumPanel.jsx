"use client";

import { useTranslations } from "next-intl";
import {
  ArrowRight,
  HeartPulse,
  KeyRound,
  ShieldCheck,
  Undo2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getManualItemVoteCount,
  getPersonFromMembers,
  isManualItemApproved,
} from "@/features/death-vault/utils";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

export function VaultSimulationQuorumPanel({
  state,
  members,
  stage,
  expired,
  acceptedCount,
  hasQuorum,
  eligibleVerifiers,
  manualItems,
  onVoteVerifier,
  onSimulatedDateChange,
  onCompleteCooling,
  onTriggerAliveFreeze,
  onToggleManualItemVote,
}) {
  const t = useTranslations("DeathVault");
  const { protocol, trustedVerifierIds, beneficiaryIds } = state;

  return (
    <>
      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                2
              </span>
              {t("simTab.step2Title")}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                hasQuorum
                  ? "bg-success-soft text-success"
                  : "bg-secondary-surface text-muted-foreground"
              }`}
            >
              {t("quorum", { count: acceptedCount })}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            {t("simTab.rejectAndWithdrawNote")}
          </p>

          {eligibleVerifiers.length < 2 ? (
            <p className="rounded-xl border border-brand-accent/35 bg-warning-soft/65 p-3 text-xs text-warning">
              {t("simTab.needTwoVerifiersHint")}
            </p>
          ) : (
            <div className="space-y-2">
              {eligibleVerifiers.map((id) => {
                const person = getPersonFromMembers(members, id);
                if (!person) return null;
                const vote = protocol.confirmations.find(
                  (c) => c.personId === id
                )?.status;
                return (
                  <div
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <VaultMemberAvatar person={person} sizeClass="size-9" sizes="36px" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {person.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {t("simTab.independentVerifier")}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={vote === "accepted" ? "default" : "outline"}
                        disabled={!protocol.reportSubmitted || expired || stage === "released"}
                        onClick={() => onVoteVerifier(id, "accepted")}
                        className="h-8 gap-1 rounded-lg text-xs"
                      >
                        <UserCheck aria-hidden="true" className="size-3.5" />
                        {t("confirm")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={vote === "rejected" ? "destructive" : "ghost"}
                        disabled={!protocol.reportSubmitted || expired || stage === "released"}
                        onClick={() => onVoteVerifier(id, "rejected")}
                        className="h-8 gap-1 rounded-lg text-xs"
                      >
                        <XCircle aria-hidden="true" className="size-3.5" />
                        {t("reject")}
                      </Button>
                      {vote && stage !== "released" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onVoteVerifier(id, "withdraw")}
                          className="h-8 gap-1 rounded-lg text-xs text-muted-foreground"
                        >
                          <Undo2 aria-hidden="true" className="size-3.5" />
                          {t("simTab.withdrawVote")}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                3
              </span>
              {t("simTab.step3Title")}
            </h3>
            {protocol.coolingEndsAt && (
              <span className="rounded-full bg-secondary-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {t("simTab.coolingEndsOn", { date: protocol.coolingEndsAt })}
              </span>
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground">
              {t("simulatedClock")}
            </Label>
            <Input
              type="date"
              value={protocol.simulatedDate}
              onChange={(e) => onSimulatedDateChange(e.target.value)}
              className="max-w-[16rem] rounded-xl text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button
              type="button"
              size="sm"
              disabled={!hasQuorum || stage === "released" || stage === "frozen" || expired}
              onClick={onCompleteCooling}
              className="gap-1.5 rounded-xl"
            >
              <ShieldCheck aria-hidden="true" className="size-4" />
              {t("simTab.completeCooling")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!protocol.reportSubmitted}
              onClick={onTriggerAliveFreeze}
              className="gap-1.5 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <HeartPulse aria-hidden="true" className="size-4" />
              {t("iAmAlive")}
            </Button>
          </div>

          {stage === "released" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/35 bg-success-soft p-3.5 text-xs text-success">
              <p className="font-medium">{t("simTab.releasedBanner")}</p>
              <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-lg bg-surface text-xs">
                <Link href="/beneficiary-access">
                  {t("simTab.viewUnlockedPortal")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </Button>
            </div>
          )}

          {stage === "released" && manualItems.length > 0 && (
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <KeyRound aria-hidden="true" className="size-4 text-brand-accent-foreground" />
                {t("simTab.manualQuorumTitle")}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t("simTab.manualQuorumDesc")}
              </p>
              {manualItems.map((item) => {
                const approved = isManualItemApproved(state, item);
                const voteCount = getManualItemVoteCount(
                  item.id,
                  protocol.manualItemVotes,
                  trustedVerifierIds,
                  beneficiaryIds
                );
                const voters = protocol.manualItemVotes?.[item.id] || [];
                return (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-xl border border-border bg-background/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          approved
                            ? "bg-success-soft text-success"
                            : "bg-warning-soft text-warning"
                        }`}
                      >
                        {item.manualReleasedAt
                          ? t("simTab.ownerReleasedBadge")
                          : t("simTab.manualVoteProgress", { count: voteCount })}
                      </span>
                    </div>
                    {!item.manualReleasedAt && (
                      <div className="flex flex-wrap gap-1.5">
                        {trustedVerifierIds
                          .filter((id) => !beneficiaryIds.includes(id))
                          .map((vid) => {
                            const person = getPersonFromMembers(members, vid);
                            if (!person) return null;
                            const voted = voters.includes(vid);
                            return (
                              <Button
                                key={vid}
                                type="button"
                                size="sm"
                                variant={voted ? "default" : "outline"}
                                onClick={() => onToggleManualItemVote(item.id, vid)}
                                className="h-7 rounded-lg text-[11px]"
                              >
                                {person.name}
                              </Button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
