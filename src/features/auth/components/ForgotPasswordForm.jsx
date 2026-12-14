"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  return (
    <AuthCard title={t("forgot.title")} description={t("forgot.description")}>
      <Alert role="status"><AlertTitle>{t("forgot.temporarilyUnavailable")}</AlertTitle><AlertDescription>{t("forgot.otpDisabledDescription")}</AlertDescription></Alert>
      <p className="text-center"><Link href="/login" className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("forgot.backLogin")}</Link></p>
    </AuthCard>
  );
}
