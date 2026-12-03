import { getTranslations } from "next-intl/server";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";
import { RealDashboardPage } from "@/features/dashboard/components/RealDashboardPage";
import { getCurrentUserId } from "@/features/auth/server/currentUser";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const userId = await getCurrentUserId();
  const t = await getTranslations({ locale, namespace: userId ? "RealDashboard" : "Dashboard" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default async function Page() {
  const userId = await getCurrentUserId();
  return userId ? <RealDashboardPage /> : <DashboardPage />;
}
