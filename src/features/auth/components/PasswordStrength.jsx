import { useTranslations } from "next-intl";
import { Progress } from "@/components/ui/progress";

export function PasswordStrength({ password }) {
  const t = useTranslations("Auth.register");
  if (!password) return null;

  const score = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/i.test(password) && /\d/.test(password),
    /[^a-z\d]/i.test(password),
  ].filter(Boolean).length;
  const level = score <= 1 ? "strengthWeak" : score === 2 ? "strengthFair" : score === 3 ? "strengthGood" : "strengthStrong";

  return (
    <div className="space-y-2" aria-live="polite">
      <Progress value={score * 25} aria-label={t("strength", { level: t(level) })} />
      <p className="text-caption text-muted-foreground">{t("strength", { level: t(level) })}</p>
    </div>
  );
}
