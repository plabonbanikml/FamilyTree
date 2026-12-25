"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  FileCheck2,
  FileText,
  FlaskConical,
  HeartPulse,
  Paperclip,
  RotateCcw,
  Send,
  ShieldCheck,
  Undo2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumber, getPersonFromMembers } from "@/features/memorial/utils";
import { MemorialMemberAvatar } from "@/features/memorial/components/MemorialMemberAvatar";

export function MemorialDryRunSimulator({
  state,
  members,
  stage,
  expired,
  acceptedQuorumCount,
  quorumMet,
  eligibleVerifiers,
  effectiveReporterId,
  onReporterChange,
  evidenceDraft,
  evidenceError,
  onEvidenceSelect,
  onSubmitReport,
  onVoteVerifier,
  onPublishNow,
  onFreezeAlive,
  onResetDryRun,
  onOpenPublishedMemorial,
}) {
  const t = useTranslations("Memorial");
  const locale = useLocale();
  const { consent, protocol } = state;

  return (
    <Card className="rounded-2xl border border-brand-accent/40 bg-surface shadow-2xs">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <FlaskConical
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-brand-accent-foreground"
            />
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {t("sim.title")}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {t("sim.subtitle")}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetDryRun}
            className="h-8 gap-1 rounded-xl text-xs"
          >
            <RotateCcw className="size-3" />
            {t("sim.resetBtn")}
          </Button>
        </div>

        {members.length === 0 ? (
          <p className="rounded-xl bg-secondary-surface/50 p-3 text-xs text-muted-foreground">
            {t("sim.needMembersHint")}
          </p>
        ) : (
          <div className="space-y-3">
            {!protocol.reportSubmitted ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="mem-sim-reporter"
                    className="text-[11px] font-medium text-muted-foreground"
                  >
                    {t("sim.reporterLabel")}
                  </Label>
                  <Select value={effectiveReporterId} onValueChange={onReporterChange}>
                    <SelectTrigger
                      id="mem-sim-reporter"
                      className="h-9 w-full rounded-xl text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">
                    {t("sim.evidenceLabel")}
                  </Label>
                  <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary-surface/50 px-3 text-xs text-foreground hover:border-primary/50">
                    <Paperclip className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">
                      {evidenceDraft
                        ? evidenceDraft.name
                        : t("sim.attachEvidenceBtn")}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      className="sr-only"
                      onChange={onEvidenceSelect}
                    />
                  </label>
                  {evidenceError && (
                    <p className="text-xs font-medium text-destructive">
                      {evidenceError}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  disabled={consent.verifierIds.length < 2}
                  onClick={onSubmitReport}
                  className="h-9 gap-1.5 rounded-xl text-xs"
                >
                  <FileCheck2 className="size-3.5" />
                  {t("sim.submitReportBtn")}
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">
                    {t("sim.quorumProgress", {
                      count: formatNumber(acceptedQuorumCount, locale),
                    })}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {t("sim.expiresOn", { date: protocol.expiresAt || "—" })}
                  </span>
                </div>

                {protocol.evidence && (
                  <div className="overflow-hidden rounded-xl border border-border bg-secondary-surface/50">
                    {protocol.evidence.type?.startsWith("image/") &&
                    protocol.evidence.url ? (
                      <div className="relative h-32 w-full">
                        <Image
                          src={protocol.evidence.url}
                          alt={protocol.evidence.name}
                          fill
                          sizes="380px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-2 text-xs">
                        <FileText className="size-4 shrink-0 text-primary" />
                        <span className="truncate font-medium text-foreground">
                          {protocol.evidence.name}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {eligibleVerifiers.map((id) => {
                  const person = getPersonFromMembers(members, id);
                  if (!person) return null;
                  const vote = protocol.confirmations.find(
                    (c) => c.personId === id
                  )?.status;
                  return (
                    <div
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <MemorialMemberAvatar
                          person={person}
                          sizeClass="size-7"
                          sizes="28px"
                        />
                        <span className="text-xs font-semibold text-foreground">
                          {person.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant={vote === "accepted" ? "default" : "outline"}
                          disabled={stage === "published" || expired}
                          onClick={() => onVoteVerifier(id, "accepted")}
                          className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                        >
                          <UserCheck className="size-3" />
                          {t("sim.confirm")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={vote === "rejected" ? "destructive" : "ghost"}
                          disabled={stage === "published" || expired}
                          onClick={() => onVoteVerifier(id, "rejected")}
                          className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                        >
                          <XCircle className="size-3" />
                          {t("sim.reject")}
                        </Button>
                        {vote && stage !== "published" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onVoteVerifier(id, "withdraw")}
                            className="h-7 rounded-lg px-1.5 text-[11px] text-muted-foreground"
                            aria-label={t("sim.withdraw")}
                          >
                            <Undo2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      !quorumMet || stage === "published" || stage === "frozen"
                    }
                    onClick={onPublishNow}
                    className="gap-1.5 rounded-xl text-xs"
                  >
                    <Send className="size-3.5" />
                    {t("sim.publishNowBtn")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onFreezeAlive}
                    className="gap-1.5 rounded-xl border-destructive/40 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <HeartPulse className="size-3.5" />
                    {t("sim.freezeAliveBtn")}
                  </Button>
                </div>

                {stage === "published" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={onOpenPublishedMemorial}
                    className="w-full gap-1.5 rounded-xl text-xs"
                  >
                    <ShieldCheck className="size-3.5" />
                    {t("sim.viewPublishedBtn")}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
