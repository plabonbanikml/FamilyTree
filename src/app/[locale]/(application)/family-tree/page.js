import { getTranslations } from "next-intl/server";
import { FamilyTreePage } from "@/features/family-tree/components/FamilyTreePage";
import { RealFamilyTreePage } from "@/features/family-tree/components/RealFamilyTreePage";
import { FamilyTreeSignIn } from "@/features/family-tree/components/FamilyTreeSignIn";
import { getCurrentUserId } from "@/features/auth/server/currentUser";

// This page reads the request's verified session before selecting private data.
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

export default async function Page({ searchParams }) {
  const allowPreviewFallback = process.env.NODE_ENV !== "production";
  if (allowPreviewFallback && (await searchParams).demo === "1") return <FamilyTreePage />;
  const userId = await getCurrentUserId();
  if (userId) return <RealFamilyTreePage currentUserId={userId} />;
  return allowPreviewFallback ? <FamilyTreePage /> : <FamilyTreeSignIn />;
}
