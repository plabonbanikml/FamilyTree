import { notFound } from "next/navigation";
import { NotificationProvider } from "@/features/notifications/context/NotificationContext";
import { AppShell } from "@/components/layout/AppShell";
import { SocialFeedProvider } from "@/features/social-feed/context/SocialFeedContext";
import { MessagingProvider } from "@/features/messaging/context/MessagingContext";
import { CareProvider } from "@/features/family-care/context/CareContext";
import { EmergencyProvider } from "@/features/emergency/context/EmergencyContext";

export default function ApplicationLayout({ children }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <NotificationProvider><SocialFeedProvider><MessagingProvider><CareProvider><EmergencyProvider><AppShell>{children}</AppShell></EmergencyProvider></CareProvider></MessagingProvider></SocialFeedProvider></NotificationProvider>;
}
