import { getTranslations } from "next-intl/server";
import { FamilyTreePage } from "@/features/family-tree/components/FamilyTreePage";

export const instant = false;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "FamilyTree" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: { index: false, follow: false },
  };
}

export default function Page() {
  return <FamilyTreePage />;
}
