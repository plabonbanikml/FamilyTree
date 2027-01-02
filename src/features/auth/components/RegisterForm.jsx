"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, Copy, KeyRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { BirthDateField } from "@/features/auth/components/BirthDateField";
import { PasswordStrength } from "@/features/auth/components/PasswordStrength";
import {
  validateRegistration,
  focusFirstError,
  hasErrors,
  refreshVisibleErrors,
} from "@/features/auth/validations/authValidation";
import { authClient } from "@/features/auth/authClient";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function RegisterForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const dashboardPath = locale === "en" ? "/dashboard" : `/${locale}/dashboard`;
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    birthDay: "",
    birthMonth: "",
    birthYear: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState(null);

  function changeValue(key, value) {
    const next = { ...values, [key]: value };
    setValues(next);
    setErrors((current) =>
      hasErrors(current)
        ? refreshVisibleErrors(current, validateRegistration(next, t))
        : current
    );
    setSubmitError(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validateRegistration(values, t);
    setErrors(nextErrors);
    setSubmitError(false);
    if (hasErrors(nextErrors)) return focusFirstError(nextErrors);
    setLoading(true);
    try {
      const birthDate = `${values.birthYear}-${values.birthMonth.padStart(2, "0")}-${values.birthDay.padStart(2, "0")}`;
      const result = await authClient.signUp.email({
        name: `${values.firstName.trim()} ${values.lastName.trim()}`,
        email: values.email.trim(),
        password: values.password,
        dateOfBirth: new Date(`${birthDate}T00:00:00.000Z`),
      });
      if (result.error) throw new Error(result.error.code || "registrationFailed");
      setValues((current) => ({ ...current, password: "", confirmPassword: "" }));

      const secRes = await fetch("/api/auth/local/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bootstrapRecoveryCodes" }),
      }).catch(() => null);
      if (secRes?.ok) {
        const secData = await secRes.json().catch(() => null);
        if (Array.isArray(secData?.codes) && secData.codes.length > 0) {
          setRecoveryCodes(secData.codes);
          return;
        }
      }
      window.location.assign(dashboardPath);
    } catch {
      setSubmitError(true);
    } finally {
      setLoading(false);
    }
  }

  async function copyCodes() {
    if (!recoveryCodes?.length) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      toast.success(t("localSecurity.codesCopied"));
    } catch {
      toast.error(t("common.unavailable"));
    }
  }

  if (recoveryCodes) {
    return (
      <AuthCard
        title={t("localSecurity.recoveryTitle")}
        description={t("localSecurity.recoverySaveNotice")}
        wide
      >
        <div className="space-y-5">
          <Alert className="border-success bg-success-soft text-success">
            <CheckCircle2 aria-hidden="true" />
            <AlertTitle>{t("localSecurity.accountCreatedTitle")}</AlertTitle>
            <AlertDescription>
              {t("localSecurity.accountCreatedDesc")}
            </AlertDescription>
          </Alert>
          <div className="rounded-xl border border-border bg-secondary-surface/60 p-4">
            <p className="mb-3 flex items-center gap-2 text-caption font-semibold text-foreground">
              <KeyRound aria-hidden="true" className="size-4 text-primary" />
              {t("localSecurity.codesHeading")}
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {recoveryCodes.map((code) => (
                <li
                  key={code}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-center font-mono text-caption font-semibold tracking-wider text-foreground"
                >
                  {code}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copyCodes} className="flex-1">
              <Copy aria-hidden="true" className="size-4" />
              {t("localSecurity.copyCodes")}
            </Button>
            <Button
              type="button"
              className="flex-1"
              onClick={() => {
                window.location.assign(dashboardPath);
              }}
            >
              {t("localSecurity.continueDashboard")}
            </Button>
          </div>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("register.title")}
      description={t("register.description")}
      eyebrow={t("register.step")}
      wide
    >
      <form method="post" noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="firstName"
            label={t("register.firstName")}
            autoComplete="given-name"
            required
            value={values.firstName}
            onChange={(event) => changeValue("firstName", event.target.value)}
            error={errors.firstName}
          />
          <FormField
            id="lastName"
            label={t("register.lastName")}
            autoComplete="family-name"
            required
            value={values.lastName}
            onChange={(event) => changeValue("lastName", event.target.value)}
            error={errors.lastName}
          />
        </div>
        <FormField
          id="email"
          label={t("common.email")}
          type="email"
          autoComplete="email"
          placeholder={t("common.emailPlaceholder")}
          required
          value={values.email}
          onChange={(event) => changeValue("email", event.target.value)}
          error={errors.email}
        />
        <BirthDateField
          values={values}
          onChange={changeValue}
          error={errors.dateOfBirth}
        />
        <PasswordField
          id="password"
          label={t("common.password")}
          autoComplete="new-password"
          required
          value={values.password}
          onChange={(event) => changeValue("password", event.target.value)}
          error={errors.password}
          hint={t("register.strengthHint")}
        />
        <PasswordStrength password={values.password} />
        <PasswordField
          id="confirmPassword"
          label={t("register.confirmPassword")}
          autoComplete="new-password"
          required
          value={values.confirmPassword}
          onChange={(event) => changeValue("confirmPassword", event.target.value)}
          error={errors.confirmPassword}
        />
        <div className="space-y-2">
          <div className="flex min-h-11 items-center gap-3">
            <Checkbox
              id="terms"
              checked={values.terms}
              onCheckedChange={(checked) =>
                changeValue("terms", checked === true)
              }
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "terms-error" : "terms-details"}
            />
            <Label htmlFor="terms" className="cursor-pointer text-caption">
              {t("register.terms")}
            </Label>
          </div>
          {errors.terms && (
            <p id="terms-error" className="text-caption text-destructive">
              {errors.terms}
            </p>
          )}
          <details
            id="terms-details"
            className="rounded-md border bg-secondary-surface px-3 py-2 text-caption text-muted-foreground"
          >
            <summary className="cursor-pointer font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              {t("register.termsRead")}
            </summary>
            <p className="mt-2">{t("register.termsDetails")}</p>
          </details>
        </div>
        {submitError && (
          <Alert variant="destructive" role="alert">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>{t("common.unavailable")}</AlertTitle>
          </Alert>
        )}
        <Button type="submit" loading={loading} className="w-full">
          {t("register.submit")}
        </Button>
      </form>
      <p className="text-center text-caption text-muted-foreground">
        {t("register.hasAccount")}{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t("register.loginLink")}
        </Link>
      </p>
    </AuthCard>
  );
}
