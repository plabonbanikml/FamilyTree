import { PublicLayout } from "@/components/layout/PublicLayout";
import { HeroSection } from "@/features/landing/components/HeroSection";
import { FeaturesSection } from "@/features/landing/components/FeaturesSection";
import { HowItWorksSection } from "@/features/landing/components/HowItWorksSection";
import { PrivacySection } from "@/features/landing/components/PrivacySection";
import { Footer } from "@/features/landing/components/Footer";

export function LandingPage() {
  return (
    <PublicLayout fullWidth>
      <main id="main-content">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PrivacySection />
      </main>
      <Footer />
    </PublicLayout>
  );
}
