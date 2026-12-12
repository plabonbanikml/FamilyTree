import { PublicLayout } from "@/components/layout/PublicLayout";
import { ScrollProgressBar } from "@/features/landing/components/ScrollProgressBar";
import { BackToTopButton } from "@/features/landing/components/BackToTopButton";
import { HeroSection } from "@/features/landing/components/HeroSection";
import { EmotionalStorySection } from "@/features/landing/components/EmotionalStorySection";
import { FamilyTreeSection } from "@/features/landing/components/FamilyTreeSection";
import { FeaturesSection } from "@/features/landing/components/FeaturesSection";
import { InteractiveSimulatorsSection } from "@/features/landing/components/InteractiveSimulatorsSection";
import { HowItWorksSection } from "@/features/landing/components/HowItWorksSection";
import { PrivacySection } from "@/features/landing/components/PrivacySection";
import { FaqSection } from "@/features/landing/components/FaqSection";
import { CallToActionSection } from "@/features/landing/components/CallToActionSection";
import { Footer } from "@/features/landing/components/Footer";

export function LandingPage() {
  return (
    <PublicLayout fullWidth>
      <ScrollProgressBar />
      <main id="main-content">
        <HeroSection />
        <EmotionalStorySection />
        <FamilyTreeSection />
        <FeaturesSection />
        <InteractiveSimulatorsSection />
        <HowItWorksSection />
        <PrivacySection />
        <FaqSection />
        <CallToActionSection />
      </main>
      <Footer />
      <BackToTopButton />
    </PublicLayout>
  );
}
