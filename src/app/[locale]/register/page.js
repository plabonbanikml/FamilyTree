import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth.register" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: { index: false, follow: false },
  };
}

export default function RegisterPage() {
  return <RegisterForm emailConfigured={process.env.NODE_ENV === "development" || Boolean(process.env.AUTH_SMTP_HOST && process.env.AUTH_SMTP_FROM)} />;
}
