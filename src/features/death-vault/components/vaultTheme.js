import {
  Building2,
  ClipboardList,
  Feather,
  HeartHandshake,
  KeyRound,
  Landmark,
  Sparkles,
} from "lucide-react";

export const CATEGORY_META = {
  letters: {
    icon: Feather,
    badge: "bg-primary-soft text-primary border-primary/20",
    iconBox: "bg-primary-soft text-primary",
  },
  wishes: {
    icon: HeartHandshake,
    badge: "bg-rose-500/10 text-rose-700 border-rose-200/80 dark:text-rose-300",
    iconBox: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
  },
  property: {
    icon: Building2,
    badge: "bg-amber-500/12 text-amber-800 border-amber-300/60 dark:text-amber-300",
    iconBox: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
  financial: {
    icon: Landmark,
    badge: "bg-emerald-500/10 text-emerald-700 border-emerald-200/80 dark:text-emerald-300",
    iconBox: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  digital: {
    icon: KeyRound,
    badge: "bg-sky-500/10 text-sky-700 border-sky-200/80 dark:text-sky-300",
    iconBox: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
  instructions: {
    icon: ClipboardList,
    badge: "bg-orange-500/10 text-orange-700 border-orange-200/80 dark:text-orange-300",
    iconBox: "bg-orange-500/12 text-orange-700 dark:text-orange-400",
  },
  memories: {
    icon: Sparkles,
    badge: "bg-fuchsia-500/10 text-fuchsia-700 border-fuchsia-200/80 dark:text-fuchsia-300",
    iconBox: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-400",
  },
};

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.letters;
}
