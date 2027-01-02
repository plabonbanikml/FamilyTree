"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { PasswordStrength } from "@/features/auth/components/PasswordStrength";
import {
  validateReset,
  focusFirstError,
  hasErrors,
} from "@/features/auth/validations/authValidation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ResetPasswordForm({ expired = false }) {
  const t = useTranslations("Auth");
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState("recovery");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validateReset(values, t);
    const factorMissing =
      mode === "recovery"
        ? recoveryCode.trim().length < 8
        : !/^\d{6}$/.test(totpCode);
    if (!email.trim() || factorMissing) {
      setErrors({
        ...nextErrors,
        email: !email.trim() ? t("common.required") : null,
        code: factorMissing ? t("reset.invalidCode") : null,
      });
      return document
        .getElementById(!email.trim() ? "reset-email" : "reset-code")
        ?.focus();
    }
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return focusFirstError(nextErrors);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/local/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          newPassword: values.password,
          ...(mode === "recovery"
            ? { recoveryCode: recoveryCode.trim() }
            : { totpCode: totpCode.trim() }),
        }),
      });
      if (!response.ok) {
        setErrors((current) => ({ ...current, code: t("reset.invalidCode") }));
        return;
      }
      setValues({ password: "", confirmPassword: "" });
      setRecoveryCode("");
      setTotpCode("");
      setComplete(true);
    } catch {
      setErrors((current) => ({ ...current, code: t("common.unavailable") }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title={expired ? t("reset.invalidTitle") : t("reset.title")}
      description={
        expired ? t("reset.invalidDescription") : t("reset.description")
      }
    >
      {expired ? (
        <div className="space-y-5">
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>{t("reset.invalidTitle")}</AlertTitle>
            <AlertDescription>{t("reset.invalidDescription")}</AlertDescription>
          </Alert>
          <Button asChild className="w-full">
            <Link href="/forgot-password">{t("reset.restart")}</Link>
          </Button>
        </div>
      ) : complete ? (
        <Alert className="border-success bg-success-soft text-success">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>{t("reset.successTitle")}</AlertTitle>
          <AlertDescription>{t("reset.successDescription")}</AlertDescription>
        </Alert>
      ) : (
        <form method="post" noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormField
            id="reset-email"
            label={t("common.email")}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "recovery" ? "default" : "outline"}
              className="flex-1"
              onClick={() => {
                setMode("recovery");
                setErrors((c) => ({ ...c, code: null }));
              }}
            >
              {t("localSecurity.recoveryCodeLabel")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "totp" ? "default" : "outline"}
              className="flex-1"
              onClick={() => {
                setMode("totp");
                setErrors((c) => ({ ...c, code: null }));
              }}
            >
              {t("localSecurity.totpCodeLabel")}
            </Button>
          </div>
          {mode === "recovery" ? (
            <FormField
              id="reset-code"
              label={t("localSecurity.recoveryCodeLabel")}
              placeholder="XXXX-XXXX-XXXX"
              autoComplete="one-time-code"
              required
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              error={errors.code}
            />
          ) : (
            <FormField
              id="reset-code"
              label={t("localSecurity.totpCodeLabel")}
              inputMode="numeric"
              placeholder="000000"
              autoComplete="one-time-code"
              required
              value={totpCode}
              onChange={(event) =>
                setTotpCode(
                  event.target.value.replace(/[^0-9]/g, "").slice(0, 6)
                )
              }
              error={errors.code}
            />
          )}
          <PasswordField
            id="password"
            label={t("reset.newPassword")}
            autoComplete="new-password"
            required
            value={values.password}
            onChange={(event) =>
              setValues({ ...values, password: event.target.value })
            }
            error={errors.password}
          />
          <PasswordStrength password={values.password} />
          <PasswordField
            id="confirmPassword"
            label={t("reset.confirmPassword")}
            autoComplete="new-password"
            required
            value={values.confirmPassword}
            onChange={(event) =>
              setValues({ ...values, confirmPassword: event.target.value })
            }
            error={errors.confirmPassword}
          />
          <Button type="submit" loading={loading} className="w-full">
            {t("reset.submit")}
          </Button>
        </form>
      )}
      <p className="text-center">
        <Link
          href="/login"
          className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t("reset.backLogin")}
        </Link>
      </p>
    </AuthCard>
  );
}
