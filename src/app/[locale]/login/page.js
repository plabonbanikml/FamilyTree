import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/features/auth/components/LoginForm";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth.login" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: { index: false, follow: false },
  };
}

export default function LoginPage() {
  return <LoginForm demoEnabled={process.env.NODE_ENV === "development"} />;
}
