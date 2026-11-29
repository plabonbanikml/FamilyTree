"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { PasswordField } from "@/features/auth/components/PasswordField";
import { PasswordStrength } from "@/features/auth/components/PasswordStrength";
import { useDemoContext } from "@/features/auth/context/DemoUserContext";
import { validateRegistration, focusFirstError, hasErrors } from "@/features/auth/validations/authValidation";
import { mockRegister } from "@/features/auth/utils/mockAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function RegisterForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const { setPendingEmail } = useDemoContext();
  const [values, setValues] = useState({ firstName: "", lastName: "", email: "", dateOfBirth: "", gender: "", password: "", confirmPassword: "", terms: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validateRegistration(values, t);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return focusFirstError(nextErrors);
    setLoading(true);
    try {
      await mockRegister();
      setPendingEmail(values.email.trim());
      setValues((current) => ({ ...current, password: "", confirmPassword: "" }));
      router.push("/verify-email");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title={t("register.title")} description={t("register.description")} wide>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="firstName" label={t("register.firstName")} autoComplete="given-name" required value={values.firstName} onChange={(event) => setValues({ ...values, firstName: event.target.value })} error={errors.firstName} />
          <FormField id="lastName" label={t("register.lastName")} autoComplete="family-name" required value={values.lastName} onChange={(event) => setValues({ ...values, lastName: event.target.value })} error={errors.lastName} />
        </div>
        <FormField id="email" label={t("common.email")} type="email" autoComplete="email" placeholder={t("common.emailPlaceholder")} required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} error={errors.email} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="dateOfBirth" label={t("register.dateOfBirth")} type="date" autoComplete="bday" required value={values.dateOfBirth} onChange={(event) => setValues({ ...values, dateOfBirth: event.target.value })} error={errors.dateOfBirth} />
          <div className="space-y-2">
            <Label htmlFor="gender">{t("register.gender")}</Label>
            <Select value={values.gender} onValueChange={(gender) => setValues({ ...values, gender })}>
              <SelectTrigger id="gender" className="w-full"><SelectValue placeholder={t("register.genderPlaceholder")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="woman">{t("register.genderWoman")}</SelectItem>
                <SelectItem value="man">{t("register.genderMan")}</SelectItem>
                <SelectItem value="nonbinary">{t("register.genderNonbinary")}</SelectItem>
                <SelectItem value="prefer-not">{t("register.genderPreferNot")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <PasswordField id="password" label={t("common.password")} autoComplete="new-password" required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} error={errors.password} hint={t("register.strengthHint")} />
        <PasswordStrength password={values.password} />
        <PasswordField id="confirmPassword" label={t("register.confirmPassword")} autoComplete="new-password" required value={values.confirmPassword} onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })} error={errors.confirmPassword} />
        <div className="space-y-2">
          <div className="flex min-h-11 items-center gap-3">
            <Checkbox id="terms" checked={values.terms} onCheckedChange={(checked) => setValues({ ...values, terms: checked === true })} aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? "terms-error" : "terms-details"} />
            <Label htmlFor="terms" className="cursor-pointer text-caption">{t("register.terms")}</Label>
          </div>
          {errors.terms && <p id="terms-error" className="text-caption text-destructive">{errors.terms}</p>}
          <details id="terms-details" className="rounded-md border bg-secondary-surface px-3 py-2 text-caption text-muted-foreground">
            <summary className="cursor-pointer font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">{t("register.termsRead")}</summary>
            <p className="mt-2">{t("register.termsDetails")}</p>
          </details>
        </div>
        <Button type="submit" loading={loading} className="w-full">{t("register.submit")}</Button>
      </form>
      <p className="text-center text-caption text-muted-foreground">{t("register.hasAccount")} <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("register.loginLink")}</Link></p>
    </AuthCard>
  );
}
