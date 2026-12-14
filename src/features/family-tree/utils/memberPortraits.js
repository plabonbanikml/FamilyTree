import { findKinship } from "@/features/family-tree/utils/relationshipCalculator";

export function getMemberPortrait(memberId, customPhoto = null) {
  void memberId;
  return customPhoto || null;
}

export function getSmartRoleKey(member, members = [], selfId = null) {
  if (!member) return "relative";
  if (selfId && member.id === selfId) return "self";
  if (selfId && members.length > 0) {
    const kinship = findKinship(selfId, member.id, members);
    if (kinship.connected && kinship.roleKey && kinship.roleKey !== "relative") {
      return kinship.roleKey;
    }
  }
  return member.roleKey || "relative";
}

const GENERATION_THEMES = [
  {
    ring: "ring-amber-300/80",
    accent: "bg-amber-400/85",
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
    avatarBg: "bg-amber-50 text-amber-800",
  },
  {
    ring: "ring-primary/35",
    accent: "bg-primary/80",
    badge: "bg-primary-soft text-primary border-primary/20",
    avatarBg: "bg-primary-soft text-primary",
  },
  {
    ring: "ring-teal-300/80",
    accent: "bg-teal-500/80",
    badge: "bg-teal-50 text-teal-800 border-teal-200/80",
    avatarBg: "bg-teal-50 text-teal-800",
  },
  {
    ring: "ring-rose-300/80",
    accent: "bg-rose-400/80",
    badge: "bg-rose-50 text-rose-800 border-rose-200/80",
    avatarBg: "bg-rose-50 text-rose-800",
  },
];

export function getGenerationTheme(levelIndex) {
  const safeIndex = Math.max(0, levelIndex) % GENERATION_THEMES.length;
  return GENERATION_THEMES[safeIndex];
}
