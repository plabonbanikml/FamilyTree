import { getTranslations } from "next-intl/server";
import { LandingPage } from "@/features/landing/components/LandingPage";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("homeTitle"), description: t("homeDescription") };
}

export default function Home() {
  return <LandingPage />;
}
