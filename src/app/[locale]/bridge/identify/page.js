import { getTranslations } from "next-intl/server";
import { EmergencyPhotoIdentifyClient } from "@/features/emergency-bridge/components/EmergencyPhotoIdentifyClient";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "EmergencyBridge" });
  return {
    title: `${t("photoId.portalTitle")} | FamilyTree`,
    description: t("photoId.portalSubtitle"),
    robots: { index: false, follow: false },
  };
}

export default function EmergencyPhotoIdentifyPage() {
  return <EmergencyPhotoIdentifyClient />;
}
