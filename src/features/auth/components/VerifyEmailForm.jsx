"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { FormField } from "@/features/auth/components/FormField";
import { authClient } from "@/features/auth/authClient";
import { useDemoContext } from "@/features/auth/context/DemoUserContext";
import { maskEmail } from "@/features/auth/utils/mockAuth";
import { validateOtp } from "@/features/auth/validations/authValidation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function VerifyEmailForm() {
  const t = useTranslations("Auth");
  const { pendingEmail } = useDemoContext();
  const [email, setEmail] = useState(pendingEmail || "");
  const inputs = useRef([]);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(30);

  useEffect(() => {
    if (seconds === 0 || status === "success") return undefined;
    const timer = window.setTimeout(() => setSeconds((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, status]);

  function updateDigits(index, raw) {
    const incoming = raw
      .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - "০".charCodeAt(0)))
      .replace(/\D/g, "")
      .slice(0, 6 - index);
    const next = [...digits];
    if (!incoming) next[index] = "";
    else [...incoming].forEach((digit, offset) => { next[index + offset] = digit; });
    setDigits(next);
    setError(null);
    if (incoming) inputs.current[Math.min(index + incoming.length, 5)]?.focus();
  }

  function handlePaste(event, index) {
    event.preventDefault();
    updateDigits(index, event.clipboardData.getData("text"));
  }

  function handleKeyDown(event, index) {
    if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); inputs.current[index - 1]?.focus(); }
    if (event.key === "ArrowRight" && index < 5) { event.preventDefault(); inputs.current[index + 1]?.focus(); }
    if (event.key === "Home") { event.preventDefault(); inputs.current[0]?.focus(); }
    if (event.key === "End") { event.preventDefault(); inputs.current[5]?.focus(); }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const code = digits.join("");
    const validationError = validateOtp(code, t);
    if (!email.trim()) { setError(t("common.required")); return document.getElementById("verify-email")?.focus(); }
    setError(validationError);
    if (validationError) return inputs.current[digits.findIndex((digit) => !digit) >= 0 ? digits.findIndex((digit) => !digit) : 0]?.focus();
    setLoading(true);
    try {
      const result = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: code });
      if (!result.error) {
        setDigits(["", "", "", "", "", ""]);
        setStatus("success");
      } else {
        setError(t("verify.invalidCode"));
        inputs.current[0]?.focus();
      }
    } catch {
      setError(t("common.unavailable"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title={t("verify.title")} description={process.env.NODE_ENV === "development" ? t("verify.devDescription") : email ? t("verify.description", { email: maskEmail(email) }) : t("verify.descriptionNoEmail")} eyebrow={t("verify.step")}>
      {status === "success" ? (
        <div className="space-y-5">
          <Alert className="border-success bg-success-soft text-success"><CheckCircle2 aria-hidden="true" /><AlertTitle>{t("verify.successTitle")}</AlertTitle><AlertDescription>{t("verify.successDescription")}</AlertDescription></Alert>
          <Button asChild className="w-full"><Link href="/login">{t("verify.goLogin")}</Link></Button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <FormField id="verify-email" label={t("common.email")} type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <div className="space-y-2">
            <p id="otp-label" className="text-nav font-medium">{t("verify.codeLabel")}</p>
            <div role="group" aria-labelledby="otp-label" aria-describedby={error ? "otp-error" : "otp-hint"} className="flex justify-between gap-1.5 sm:gap-2">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => { inputs.current[index] = element; }}
                  id={`otp-${index}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  aria-label={t("verify.digitLabel", { number: index + 1 })}
                  aria-invalid={Boolean(error)}
                  className="h-12 min-w-0 w-12 flex-1 rounded-md border border-input bg-surface text-center text-body font-semibold outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive"
                  value={digit}
                  onChange={(event) => updateDigits(index, event.target.value)}
                  onPaste={(event) => handlePaste(event, index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                />
              ))}
            </div>
            {error ? <p id="otp-error" className="text-caption text-destructive" role="alert">{error}</p> : <p id="otp-hint" className="text-caption text-muted-foreground">{t("verify.codeHint")}</p>}
          </div>
          <Button type="submit" loading={loading} className="w-full">{t("verify.submit")}</Button>
          <div className="flex flex-wrap items-center justify-between gap-3 text-caption">
            <Button type="button" variant="link" disabled={seconds > 0 || !email.trim() || loading} className="p-0" onClick={async () => {
              setLoading(true);
              try {
                const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
                if (result.error) throw new Error("resendFailed");
                setSeconds(30); setDigits(["", "", "", "", "", ""]); setError(null); setStatus("resent"); inputs.current[0]?.focus();
              } catch { setError(t("common.unavailable")); }
              finally { setLoading(false); }
            }}>
              {seconds > 0 ? t("verify.resendIn", { seconds }) : t(process.env.NODE_ENV === "development" ? "verify.devResend" : "verify.resend")}
            </Button>
            <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{t("verify.changeEmail")}</Link>
          </div>
          {status === "resent" && <p role="status" className="text-caption text-success">{t(process.env.NODE_ENV === "development" ? "verify.devResent" : "verify.resent")}</p>}
        </form>
      )}
    </AuthCard>
  );
}
