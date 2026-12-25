"use client";

import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");

  return (
    <AuthCard title={t("forgot.title")} description={t("forgot.description")}>
      <div className="space-y-5">
        <Alert role="status">
          <KeyRound aria-hidden="true" />
          <AlertTitle>{t("forgot.confirmationTitle")}</AlertTitle>
          <AlertDescription>{t("forgot.confirmation")}</AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/reset-password">{t("forgot.tryReset")}</Link>
        </Button>
      </div>
      <p className="text-center">
        <Link
          href="/login"
          className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t("forgot.backLogin")}
        </Link>
      </p>
    </AuthCard>
  );
}
