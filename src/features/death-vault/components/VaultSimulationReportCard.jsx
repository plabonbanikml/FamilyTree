"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CheckCircle2, FileCheck2, FileText, Paperclip } from "lucide-react";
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
import {
  ALLOWED_ATTACHMENT_ACCEPT,
  REPORT_EXPIRY_DAYS,
} from "@/features/death-vault/utils";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

export function VaultSimulationReportCard({
  protocol,
  members,
  reporter,
  expired,
  effectiveReporterId,
  onSelectReporter,
  evidenceFile,
  evidenceError,
  onEvidenceSelect,
  onSubmitReport,
}) {
  const t = useTranslations("DeathVault");

  return (
    <Card className="rounded-2xl border border-border bg-surface shadow-2xs">
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
              1
            </span>
            {t("simTab.step1Title")}
          </h3>
          {protocol.reportSubmitted && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                expired
                  ? "bg-destructive/10 text-destructive"
                  : "bg-success-soft text-success"
              }`}
            >
              <CheckCircle2 className="size-3" />
              {expired ? t("simTab.expiredBadge") : t("simTab.submitted")}
            </span>
          )}
        </div>

        {!protocol.reportSubmitted ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("reporter")}
                </Label>
                <Select
                  value={effectiveReporterId}
                  onValueChange={onSelectReporter}
                >
                  <SelectTrigger className="w-full rounded-xl">
                    <SelectValue placeholder={t("simTab.selectReporter")} />
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("evidence")}
                </Label>
                <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary-surface/50 px-3 text-xs text-foreground transition-colors hover:border-primary/50">
                  <Paperclip aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate">
                    {evidenceFile
                      ? evidenceFile.name
                      : t("simTab.attachEvidenceBtn")}
                  </span>
                  <input
                    type="file"
                    accept={ALLOWED_ATTACHMENT_ACCEPT}
                    className="sr-only"
                    onChange={onEvidenceSelect}
                  />
                </label>
              </div>
            </div>
            {evidenceError && (
              <p className="text-xs font-medium text-destructive">
                {evidenceError}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground">
              {t("simTab.expiryNote", { days: REPORT_EXPIRY_DAYS })}
            </p>
            <Button
              type="button"
              size="sm"
              onClick={onSubmitReport}
              className="gap-1.5 rounded-xl"
            >
              <FileCheck2 aria-hidden="true" className="size-3.5" />
              {t("submitReport")}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-border bg-secondary-surface/50 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <VaultMemberAvatar
                  person={reporter || { name: "?" }}
                  sizeClass="size-7"
                  sizes="28px"
                />
                <span className="font-semibold text-foreground">
                  {reporter?.name || t("unknownMember")}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {t("simTab.expiresOn", { date: protocol.expiresAt || "—" })}
              </span>
            </div>

            {protocol.evidence && (
              <div className="overflow-hidden rounded-lg border border-border bg-surface">
                {protocol.evidence.type?.startsWith("image/") &&
                protocol.evidence.url ? (
                  <div className="relative h-36 w-full">
                    <Image
                      src={protocol.evidence.url}
                      alt={protocol.evidence.name}
                      fill
                      sizes="420px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2">
                    <FileText aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">
                      {protocol.evidence.name}
                    </span>
                  </div>
                )}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              {t("simTab.evidenceVisibilityNote")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
