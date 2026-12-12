import { getTranslations } from "next-intl/server";
import { PublicBridgeClient } from "@/features/emergency-bridge/components/PublicBridgeClient";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "EmergencyBridge" });
  return {
    title: t("responder.publicMetaTitle"),
    description: t("responder.publicMetaDesc"),
    robots: { index: false, follow: false },
  };
}

export default async function PublicEmergencyBridgePage({ params }) {
  const { token } = await params;
  return <PublicBridgeClient token={token} />;
}
