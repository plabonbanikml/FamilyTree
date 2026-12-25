import { getTranslations } from "next-intl/server";
import { VerifyEmailForm } from "@/features/auth/components/VerifyEmailForm";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth.verify" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: { index: false, follow: false },
  };
}

export default function VerifyEmailPage() {
  return <VerifyEmailForm />;
}
