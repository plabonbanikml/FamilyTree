import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { NotificationProvider } from "@/features/notifications/context/NotificationContext";
import { AppShell } from "@/components/layout/AppShell";
import { SocialFeedProvider } from "@/features/social-feed/context/SocialFeedContext";
import { MessagingProvider } from "@/features/messaging/context/MessagingContext";
import { CareProvider } from "@/features/family-care/context/CareContext";
import { EmergencyProvider } from "@/features/emergency/context/EmergencyContext";

export default async function ApplicationLayout({ children, params }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const userId = await getCurrentUserId();
  if (!userId) {
    const { locale } = await params;
    redirect({ href: "/login", locale });
  }
  return <NotificationProvider><SocialFeedProvider><MessagingProvider><CareProvider><EmergencyProvider><AppShell>{children}</AppShell></EmergencyProvider></CareProvider></MessagingProvider></SocialFeedProvider></NotificationProvider>;
}
