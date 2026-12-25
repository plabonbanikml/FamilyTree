"use client";

import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Link } from "@/i18n/navigation";

export function VerifyEmailForm() {
  const t = useTranslations("Auth");

  return (
    <AuthCard
      title={t("verify.title")}
      description={t("verify.descriptionNoEmail")}
    >
      <div className="space-y-5">
        <Alert role="status">
          <ShieldCheck aria-hidden="true" />
          <AlertTitle>{t("localSecurity.selfHostedNoticeTitle")}</AlertTitle>
          <AlertDescription>
            {t("localSecurity.selfHostedNoticeDesc")}
          </AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/settings">{t("localSecurity.manageSecurity")}</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">{t("verify.goLogin")}</Link>
        </Button>
      </div>
    </AuthCard>
  );
}
