import {
  House, Network, Newspaper, MessagesSquare, CalendarDays, Users,
  ShieldAlert, HeartHandshake, QrCode, Archive, KeyRound, BookHeart, Settings,
} from "lucide-react";

export const APP_NAVIGATION_GROUPS = [
  { key: "familySpace", items: [
    { key: "home", href: "/dashboard", icon: House },
    { key: "familyTree", href: "/family-tree", icon: Network },
    { key: "events", href: "/events", icon: CalendarDays },
  ] },
  { key: "connections", items: [
    { key: "socialFeed", href: "/social-feed", icon: Newspaper },
    { key: "friends", href: "/friends", icon: Users },
    { key: "messages", href: "/messages", icon: MessagesSquare },
  ] },
  { key: "careSupport", items: [
    { key: "emergency", href: "/emergency", icon: ShieldAlert },
    { key: "emergencyBridge", href: "/emergency-bridge", icon: QrCode },
    { key: "familyCare", href: "/family-care", icon: HeartHandshake },
  ] },
  { key: "legacy", items: [
    { key: "deathVault", href: "/death-vault", icon: Archive },
    { key: "beneficiaryAccess", href: "/beneficiary-access", icon: KeyRound },
    { key: "memorial", href: "/memorial", icon: BookHeart },
  ] },
];

export const SETTINGS_NAVIGATION = { key: "settings", href: "/settings", icon: Settings };

export const MOBILE_NAVIGATION = [
  { key: "home", href: "/dashboard", icon: House },
  { key: "care", href: "/family-care", icon: HeartHandshake },
  { key: "chat", href: "/messages", icon: MessagesSquare },
  { key: "emergencyShort", href: "/emergency", icon: ShieldAlert },
];

export const APP_NAVIGATION = APP_NAVIGATION_GROUPS.flatMap((group) => group.items).concat(SETTINGS_NAVIGATION);

export const PUBLIC_NAVIGATION = [
  { key: "features", href: "/#features" },
  { key: "howItWorks", href: "/#how-it-works" },
  { key: "privacy", href: "/#privacy" },
];
