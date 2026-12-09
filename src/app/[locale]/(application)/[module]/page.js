import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { APP_NAVIGATION } from "@/config/navigation";
import { ModulePlaceholder } from "@/features/dashboard/components/ModulePlaceholder";
import { MessagingPage } from "@/features/messaging/components/MessagingPage";
import { RealMessagingPage } from "@/features/messaging/components/RealMessagingPage";
import { MessagingSignIn } from "@/features/messaging/components/MessagingSignIn";
import { EventsPage } from "@/features/events/components/EventsPage";
import { FamilyCarePage } from "@/features/family-care/components/FamilyCarePage";
import { EmergencyFeedPage } from "@/features/emergency/components/EmergencyFeedPage";
import { DeathVaultPage } from "@/features/death-vault/components/DeathVaultPage";
import { BeneficiaryAccessPage } from "@/features/beneficiary-access/components/BeneficiaryAccessPage";
import { MemorialPage } from "@/features/memorial/components/MemorialPage";
import { EmergencyBridgePage } from "@/features/emergency-bridge/components/EmergencyBridgePage";
import { FriendsPage } from "@/features/friends/components/FriendsPage";
import { RoomsDirectoryPage } from "@/features/messaging/components/RoomsDirectoryPage";
import { GroupsDirectoryPage } from "@/features/messaging/components/GroupsDirectoryPage";
import { ProfilePage } from "@/features/profile/components/ProfilePage";
import { RealProfilePage } from "@/features/profile/components/RealProfilePage";
import { ProfileSignIn } from "@/features/profile/components/ProfileSignIn";
import { RealSettingsPage } from "@/features/settings/components/RealSettingsPage";
import { SettingsSignIn } from "@/features/settings/components/SettingsSignIn";
import { getCurrentUserId } from "@/features/auth/server/currentUser";

// Profile content depends on the verified request session.
export const instant = false;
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
  if (module === "beneficiary-access") {
    const t = await getTranslations({ locale, namespace: "BeneficiaryAccess" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "memorial") {
    const t = await getTranslations({ locale, namespace: "Memorial" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "emergency-bridge") {
    const t = await getTranslations({ locale, namespace: "EmergencyBridge" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "friends") {
    const t = await getTranslations({ locale, namespace: "Friends" });
    return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: false } };
  }
  if (module === "rooms") {
    const t = await getTranslations({ locale, namespace: "Messaging" });
    return { title: `${t("living.directory.roomsTitle")} | FamilyTree`, robots: { index: false, follow: false } };
  }
  if (module === "groups") {
    const t = await getTranslations({ locale, namespace: "Messaging" });
    return { title: `${t("living.directory.groupsTitle")} | FamilyTree`, robots: { index: false, follow: false } };
  }
  const item = [...APP_NAVIGATION, ...EXTRA_MODULES].find((entry) => entry.href === `/${module}`);
  if (!item) return {};
  const t = await getTranslations({ locale, namespace: "AppNav" });
  return { title: `${t(item.key)} | FamilyTree`, robots: { index: false, follow: false } };
}

export default async function Page({ params, searchParams }) {
  const { module } = await params;
  const allowPreviewFallback = process.env.NODE_ENV !== "production";
  if (module === "messages") {
    const query = await searchParams;
    if (allowPreviewFallback && query.demo === "1") return <MessagingPage />;
    const userId = await getCurrentUserId();
    if (userId) return <RealMessagingPage currentUserId={userId} />;
    return allowPreviewFallback ? <MessagingPage /> : <MessagingSignIn />;
  }
  if (module === "events") return <EventsPage />;
  if (module === "family-care") return <FamilyCarePage />;
  if (module === "emergency") return <EmergencyFeedPage />;
  if (module === "death-vault") return <DeathVaultPage />;
  if (module === "beneficiary-access") return <BeneficiaryAccessPage />;
  if (module === "memorial") return <MemorialPage />;
  if (module === "emergency-bridge") return <EmergencyBridgePage />;
  if (module === "friends") return <FriendsPage />;
  if (module === "rooms") return <RoomsDirectoryPage />;
  if (module === "groups") return <GroupsDirectoryPage />;
  if (module === "profile") {
    const query = await searchParams;
    if (allowPreviewFallback && query.demo === "1") return <ProfilePage initialMember={query.member} />;
    const userId = await getCurrentUserId();
    if (userId) return <RealProfilePage initialMember={query.member} />;
    return allowPreviewFallback ? <ProfilePage initialMember={query.member} /> : <ProfileSignIn />;
  }
  if (module === "settings" || module === "privacy-security") {
    const query = await searchParams;
    const initial = module === "privacy-security" ? "privacy" : "account";
    if (allowPreviewFallback && query.demo === "1") return <SettingsPage initial={initial} />;
    const userId = await getCurrentUserId();
    if (userId) return <RealSettingsPage initial={initial} />;
    return allowPreviewFallback ? <SettingsPage initial={initial} /> : <SettingsSignIn />;
  }
  const item = [...APP_NAVIGATION, ...EXTRA_MODULES].find((entry) => entry.href === `/${module}`);
  if (!item) notFound();
  return <ModulePlaceholder titleKey={item.key} />;
}



