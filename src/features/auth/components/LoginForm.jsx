"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, Network } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { validateLogin, focusFirstError, hasErrors, refreshVisibleErrors } from "@/features/auth/validations/authValidation";
import { authClient } from "@/features/auth/authClient";
import { useDemoContext } from "@/features/auth/context/DemoUserContext";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function LoginForm({ demoEnabled }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const { setPendingEmail } = useDemoContext();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  function changeValue(key, value) {
    const next = { ...values, [key]: value };
    setValues(next);
    setErrors((current) => hasErrors(current) ? refreshVisibleErrors(current, validateLogin(next, t)) : current);
    setStatus(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validateLogin(values, t);
    setErrors(nextErrors);
    setStatus(null);
    if (hasErrors(nextErrors)) return focusFirstError(nextErrors);
    setLoading(true);
    try {
      const result = await authClient.signIn.email({ email: values.email.trim(), password: values.password });
      if (result.error?.status === 403) {
        setPendingEmail(values.email.trim());
        router.push("/verify-email");
      } else {
        setStatus(result.error ? "error" : "success");
      }
      setValues((current) => ({ ...current, password: "" }));
    } catch {
      setStatus("unavailable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title={t("login.title")}
      description={t("login.description")}
      sideContent={<aside className="hidden min-h-[34rem] flex-col justify-between rounded-xl border bg-primary-soft p-8 lg:flex lg:p-10">
        <div className="inline-flex w-fit shrink-0 items-center justify-center rounded-xl bg-primary p-4 text-primary-foreground">
          <Network aria-hidden="true" className="h-7 w-7" />
        </div>
        <div className="space-y-5">
          <p className="text-caption font-semibold uppercase tracking-widest text-brand-accent-foreground">{t("login.sideEyebrow")}</p>
          <p className="max-w-sm text-hero font-bold text-foreground">{t("login.sideTitle")}</p>
          <p className="max-w-sm text-body text-muted-foreground">{t("login.sideDescription")}</p>
        </div>
      </aside>}
      footer={demoEnabled && status !== "success" ? <aside aria-label={t("login.demoButton")} className="mt-4 space-y-2 rounded-xl border bg-secondary-surface p-4">
        <Button asChild variant="outline" className="w-full"><Link href="/demo">{t("login.demoButton")}</Link></Button>
        <p className="text-caption text-muted-foreground">{t("login.demoDescription")}</p>
      </aside> : null}
    >
      {status === "success" ? (
        <div className="space-y-5">
          <Alert className="border-success bg-success-soft text-success">
            <CheckCircle2 aria-hidden="true" />
            <AlertTitle>{t("login.successTitle")}</AlertTitle>
            <AlertDescription>{t("login.successDescription")}</AlertDescription>
          </Alert>
          <Button asChild className="w-full"><Link href="/family-tree">{t("login.openFamilyTree")}</Link></Button>
          <Button asChild className="w-full"><Link href="/">{t("common.backHome")}</Link></Button>
          <Button type="button" variant="outline" className="w-full" onClick={async () => {
            await authClient.signOut();
            setStatus(null);
          }}>{t("login.logout")}</Button>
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
            onChange={(event) => changeValue("email", event.target.value)}
            error={errors.email}
          />
          <PasswordField
            id="password"
            label={t("common.password")}
            autoComplete="current-password"
            required
            value={values.password}
            onChange={(event) => changeValue("password", event.target.value)}
            error={errors.password}
          />
          <div className="flex justify-end">
            <Link href="/forgot-password" className="rounded text-caption font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("login.forgot")}</Link>
          </div>
          {status === "error" && (
            <Alert variant="destructive"><CircleAlert aria-hidden="true" /><AlertTitle>{t("login.invalid")}</AlertTitle></Alert>
          )}
          {status === "unavailable" && (
            <Alert variant="destructive" role="alert"><CircleAlert aria-hidden="true" /><AlertTitle>{t("common.unavailable")}</AlertTitle></Alert>
          )}
          <Button type="submit" loading={loading} className="w-full">{t("login.submit")}</Button>
        </form>
      )}
      <p className="text-center text-caption text-muted-foreground">
        {t("login.noAccount")} <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("login.registerLink")}</Link>
      </p>
    </AuthCard>
  );
}
