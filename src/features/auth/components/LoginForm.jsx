"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { validateLogin, focusFirstError, hasErrors } from "@/features/auth/validations/authValidation";
import { mockLogin } from "@/features/auth/utils/mockAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function LoginForm({ demoEnabled }) {
  const t = useTranslations("Auth");
  const [values, setValues] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validateLogin(values, t);
    setErrors(nextErrors);
    setStatus(null);
    if (hasErrors(nextErrors)) return focusFirstError(nextErrors);
    setLoading(true);
    try {
      const result = await mockLogin(values.email);
      setStatus(result.ok ? "success" : "error");
      setValues((current) => ({ ...current, password: "" }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title={t("login.title")} description={t("login.description")}>
      {status === "success" ? (
        <div className="space-y-5">
          <Alert className="border-success bg-success-soft text-success">
            <CheckCircle2 aria-hidden="true" />
            <AlertTitle>{t("login.successTitle")}</AlertTitle>
            <AlertDescription>{t("login.successDescription")}</AlertDescription>
          </Alert>
          <Button asChild className="w-full"><Link href={demoEnabled ? "/demo" : "/"}>{demoEnabled ? t("login.demoButton") : t("common.backHome")}</Link></Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormField
            id="email"
            label={t("common.email")}
            type="email"
            autoComplete="username"
            placeholder={t("common.emailPlaceholder")}
            required
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
            error={errors.email}
          />
          <PasswordField
            id="password"
            label={t("common.password")}
            autoComplete="current-password"
            required
            value={values.password}
            onChange={(event) => setValues({ ...values, password: event.target.value })}
            error={errors.password}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-h-11 items-center gap-3">
              <Checkbox id="remember" checked={values.remember} onCheckedChange={(checked) => setValues({ ...values, remember: checked === true })} />
              <Label htmlFor="remember" className="cursor-pointer text-caption">{t("login.remember")}</Label>
            </div>
            <Link href="/forgot-password" className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("login.forgot")}</Link>
          </div>
          <p className="text-caption text-muted-foreground">{t("login.rememberNote")}</p>
          {status === "error" && (
            <Alert variant="destructive"><CircleAlert aria-hidden="true" /><AlertTitle>{t("login.invalid")}</AlertTitle></Alert>
          )}
          <Button type="submit" loading={loading} className="w-full">{t("login.submit")}</Button>
          <p className="text-caption text-muted-foreground">{t("login.example")}</p>
        </form>
      )}
      <p className="text-center text-caption text-muted-foreground">
        {t("login.noAccount")} <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("login.registerLink")}</Link>
      </p>
      {demoEnabled && (
        <div className="space-y-3 border-t pt-5">
          <Button asChild variant="outline" className="w-full"><Link href="/demo">{t("login.demoButton")}</Link></Button>
          <p className="text-caption text-muted-foreground">{t("login.demoDescription")}</p>
        </div>
      )}
    </AuthCard>
  );
}
