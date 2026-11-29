import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { APP_NAVIGATION } from "@/config/navigation";
import { ModulePlaceholder } from "@/features/dashboard/components/ModulePlaceholder";
import { MessagingPage } from "@/features/messaging/components/MessagingPage";
import { EventsPage } from "@/features/events/components/EventsPage";
import { FamilyCarePage } from "@/features/family-care/components/FamilyCarePage";
import { EmergencyFeedPage } from "@/features/emergency/components/EmergencyFeedPage";
import { DeathVaultPage } from "@/features/death-vault/components/DeathVaultPage";
import { ProfilePage } from "@/features/profile/components/ProfilePage";
import { SettingsPage } from "@/features/settings/components/SettingsPage";

const EXTRA_MODULES = [
  { key: "profile", href: "/profile" },
  { key: "privacySecurity", href: "/privacy-security" },
];

export async function generateMetadata({ params }) {
  const { locale, module } = await params;
  if (module === "messages") {
    const t = await getTranslations({ locale, namespace: "Messaging" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "events") {
    const t = await getTranslations({ locale, namespace: "Events" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "family-care") {
    const t = await getTranslations({ locale, namespace: "FamilyCare" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "emergency") {
    const t = await getTranslations({ locale, namespace: "EmergencyFeed" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  const item = [...APP_NAVIGATION, ...EXTRA_MODULES].find((entry) => entry.href === `/${module}`);
  if (!item) return {};
  const t = await getTranslations({ locale, namespace: "AppNav" });
  return { title: `${t(item.key)} | FamilyTree`, robots: { index: false, follow: false } };
}

export default async function Page({ params }) {
  const { module } = await params;
  if (module === "messages") return <MessagingPage />;
  if (module === "events") return <EventsPage />;
  if (module === "family-care") return <FamilyCarePage />;
  if (module === "emergency") return <EmergencyFeedPage />;
  if (module === "death-vault") return <DeathVaultPage />;
  if (module === "profile") return <ProfilePage />;
  if (module === "settings" || module === "privacy-security") return <SettingsPage initial={module === "privacy-security" ? "privacy" : "account"} />;
  const item = [...APP_NAVIGATION, ...EXTRA_MODULES].find((entry) => entry.href === `/${module}`);
  if (!item) notFound();
  return <ModulePlaceholder titleKey={item.key} />;
}



