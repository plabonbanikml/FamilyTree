import { DesignSystemShowcase } from "@/features/design-system/components/DesignSystemShowcase";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Modern Heirloom · FamilyTree",
  description: "FamilyTree design system and reusable UI foundation preview.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <DesignSystemShowcase />;
}
