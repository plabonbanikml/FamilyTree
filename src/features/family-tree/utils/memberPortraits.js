import { FAMILY_MEMBERS } from "@/mocks/familyTree";

const MEMBER_PORTRAITS = {
  mariam: "/images/family/Fatemabegum_1stgen.jpg",
  jalal: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
  amina: "/images/family/Aysha_foyez_gen2.jpg",
  rafiq: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
  nila: "/images/family/Rukhsana_ahmed_gen3.jpg",
  sami: "/images/family/Ahsan_Habib_gen3.jpg",
  tara: "/images/family/sufia_hayder_gen3.jpg",
  "demo-person": "/images/family/Nuhash_humayun_gen4.png",
  "hasan-grandmother": "/images/family/khairunnesa_1stgen.jpg",
  "hasan-grandfather": "/images/family/Abul_hossain_1stgen.jpg",
};

const KNOWN_ROLES = new Map([
  ...FAMILY_MEMBERS.map((m) => [m.id, m.roleKey]),
  ["hasan-grandmother", "grandmother"],
  ["hasan-grandfather", "grandfather"],
]);

export function getMemberPortrait(memberId, customPhoto = null) {
  return customPhoto || MEMBER_PORTRAITS[memberId] || null;
}

export function getSmartRoleKey(member, members = [], selfId = null) {
  if (!member) return "relative";
  if (member.id === selfId) return "self";
  if (KNOWN_ROLES.has(member.id)) return KNOWN_ROLES.get(member.id);
  if (selfId) {
    const self = members.find((m) => m.id === selfId);
    if (self) {
      if (self.parentIds?.includes(member.id)) return "parent";
      if (self.spouseIds?.includes(member.id)) return "partner";
      if (member.parentIds?.includes(selfId)) return "child";
      if (self.parentIds?.some((pid) => member.parentIds?.includes(pid))) return "sibling";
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
