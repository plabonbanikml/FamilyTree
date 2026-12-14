"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ResetPasswordForm() {
  const t = useTranslations("Auth");
  return <AuthCard title={t("forgot.title")} description={t("forgot.description")}><Alert role="status"><AlertTitle>{t("forgot.temporarilyUnavailable")}</AlertTitle><AlertDescription>{t("forgot.otpDisabledDescription")}</AlertDescription></Alert><p className="text-center"><Link href="/login" className="text-primary underline">{t("forgot.backLogin")}</Link></p></AuthCard>;
}
