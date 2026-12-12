"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { authClient } from "@/features/auth/authClient";
import { useDemoContext } from "@/features/auth/context/DemoUserContext";
import { validateEmail } from "@/features/auth/validations/authValidation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const { setPendingEmail } = useDemoContext();
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextError = validateEmail(email, t);
    setError(nextError);
    if (nextError) return document.getElementById("email")?.focus();
    setLoading(true);
    try {
      const result = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
      if (result.error) throw new Error("recoveryFailed");
      setPendingEmail(email.trim());
      setEmail("");
      setComplete(true);
    } catch {
      setError(t("common.unavailable"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title={t("forgot.title")} description={t("forgot.description")}>
      {complete ? (
        <div className="space-y-5">
          <Alert className="border-success bg-success-soft text-success"><CheckCircle2 aria-hidden="true" /><AlertTitle>{t("forgot.confirmationTitle")}</AlertTitle><AlertDescription>{t(process.env.NODE_ENV === "development" ? "forgot.devConfirmation" : "forgot.confirmation")}</AlertDescription></Alert>
          <Button asChild className="w-full"><Link href="/reset-password">{t("forgot.tryReset")}</Link></Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormField id="email" label={t("common.email")} type="email" autoComplete="email" placeholder={t("common.emailPlaceholder")} required value={email} onChange={(event) => setEmail(event.target.value)} error={error} />
          <Button type="submit" loading={loading} className="w-full">{t("forgot.submit")}</Button>
        </form>
      )}
      <p className="text-center"><Link href="/login" className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("forgot.backLogin")}</Link></p>
    </AuthCard>
  );
}
