import { getTranslations } from "next-intl/server";
import { NotificationsPage } from "@/features/notifications/components/NotificationsPage";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Notifications" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default function Page() {
  return <NotificationsPage />;
}
