import { getTranslations } from "next-intl/server";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default function Page() {
  return <DashboardPage />;
}
