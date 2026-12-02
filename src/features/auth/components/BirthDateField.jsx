"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PARTS = [
  { key: "birthDay", id: "dateOfBirth", label: "birthDay", maxLength: 2, autoComplete: "bday-day" },
  { key: "birthMonth", id: "birthMonth", label: "birthMonth", maxLength: 2, autoComplete: "bday-month" },
  { key: "birthYear", id: "birthYear", label: "birthYear", maxLength: 4, autoComplete: "bday-year" },
];

export function BirthDateField({ values, onChange, error }) {
  const t = useTranslations("Auth.register");
  return <fieldset className="space-y-2">
    <legend className="font-medium">{t("dateOfBirth")}</legend>
    <div className="grid grid-cols-3 gap-3">
      {PARTS.map((part) => <div key={part.key} className="space-y-2">
        <Label htmlFor={part.id}>{t(part.label)}</Label>
        <Input
          id={part.id}
          name={part.key}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={part.autoComplete}
          maxLength={part.maxLength}
          required
          value={values[part.key]}
          onChange={(event) => onChange(part.key, event.target.value
            .replace(/[\u09e6-\u09ef]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
            .replace(/\D/g, "")
            .slice(0, part.maxLength))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "dateOfBirth-error" : undefined}
        />
      </div>)}
    </div>
    {error && <p id="dateOfBirth-error" className="text-caption text-destructive">{error}</p>}
  </fieldset>;
}
