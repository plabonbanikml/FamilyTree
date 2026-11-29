import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth.reset" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default async function ResetPasswordPage({ searchParams }) {
  const query = await searchParams;
  return <ResetPasswordForm expired={query?.state === "expired"} />;
}
