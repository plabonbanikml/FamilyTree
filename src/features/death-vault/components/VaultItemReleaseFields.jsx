"use client";

import { useTranslations } from "next-intl";
import { Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPersonFromMembers } from "@/features/death-vault/utils";
import { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";

export function VaultItemReleaseFields({
  rule,
  releaseDate,
  members,
  beneficiaryIds,
  beneficiaries,
  onRuleChange,
  onReleaseDateChange,
  onToggleBeneficiary,
}) {
  const t = useTranslations("DeathVault");

  return (
    <>
      <div className="space-y-2">
        <Label className="text-xs font-semibold text-foreground">
          {t("releaseRule")}
        </Label>
        <Select value={rule} onValueChange={onRuleChange}>
          <SelectTrigger className="w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["verified", "date", "manual", "never"].map((key) => (
              <SelectItem key={key} value={key}>
                {t(`rules.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {rule === "date" && (
          <div className="space-y-1.5 pt-1">
            <Label
              htmlFor="vault-release-date"
              className="text-xs font-semibold text-foreground"
            >
              {t("releaseDate")}
            </Label>
            <Input
              id="vault-release-date"
              type="date"
              value={releaseDate}
              onChange={(event) => onReleaseDateChange(event.target.value)}
              className="rounded-xl"
            />
            <p className="flex items-start gap-1.5 rounded-lg bg-primary-soft/50 px-2.5 py-2 text-[11px] text-foreground">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-primary"
              />
              <span>{t("dateRuleSafetyNote")}</span>
            </p>
          </div>
        )}

        {rule === "manual" && (
          <p className="flex items-start gap-1.5 rounded-lg bg-secondary-surface/65 px-2.5 py-2 text-[11px] text-muted-foreground">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-primary"
            />
            <span>{t("manualRuleSafetyNote")}</span>
          </p>
        )}
      </div>

      {rule === "never" ? (
        <div className="rounded-xl border border-border bg-secondary-surface/55 p-3.5 text-xs text-muted-foreground">
          {t("neverRuleOwnerOnlyNote")}
        </div>
      ) : (
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold text-foreground">
            {t("beneficiaries")}{" "}
            <span className="font-normal text-muted-foreground">
              ({t("optionalLabel")})
            </span>
          </legend>

          {beneficiaryIds.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {beneficiaryIds.map((id) => {
                const person = getPersonFromMembers(members, id);
                if (!person) return null;
                const checked = beneficiaries.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => onToggleBeneficiary(id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all ${
                      checked
                        ? "border-primary bg-primary-soft/60 text-foreground shadow-2xs"
                        : "border-border bg-surface text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <VaultMemberAvatar
                      person={person}
                      sizeClass="size-8"
                      sizes="32px"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-foreground">
                        {person.name}
                      </span>
                      {person.uid && (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {person.uid}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-secondary-surface/40 p-3.5 text-xs text-muted-foreground">
              {t("noBeneficiariesYetHint")}
            </p>
          )}

          {beneficiaries.length === 0 && (
            <p className="text-xs text-brand-accent-foreground">
              {t("unassignedSaveHint")}
            </p>
          )}
        </fieldset>
      )}
    </>
  );
}
