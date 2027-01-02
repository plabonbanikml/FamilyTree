import { getTranslations } from "next-intl/server";
import { SocialFeedPage } from "@/features/social-feed/components/SocialFeedPage";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "SocialFeed" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
}

export default function Page() {
  return <SocialFeedPage />;
}
