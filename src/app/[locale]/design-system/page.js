import { DesignSystemShowcase } from "@/features/design-system/components/DesignSystemShowcase";

export const metadata = {
  title: "Modern Heirloom · FamilyTree",
  description: "FamilyTree design system and reusable UI foundation preview.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
