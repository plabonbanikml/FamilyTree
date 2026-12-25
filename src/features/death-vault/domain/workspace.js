import { VAULT_CATEGORIES } from "@/features/death-vault/utils";

const PRIORITY_RANK = { immediate: 0, estate: 1, keepsake: 2 };

export function filterVaultItems(items, { categoryFilter, statusFilter, sortBy, query }) {
  const q = query.trim().toLowerCase();
  const list = items.filter((item) => {
    if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
    if (statusFilter === "immediate" && item.priority !== "immediate") return false;
    if (
      statusFilter === "unassigned" &&
      (item.rule === "never" ||
        (Array.isArray(item.beneficiaries) && item.beneficiaries.length > 0))
    ) return false;
    if (statusFilter === "manual" && item.rule !== "manual") return false;
    return !q || `${item.title} ${item.note}`.toLowerCase().includes(q);
  });
  return [...list].sort((a, b) => {
    if (sortBy === "urgency") {
      const diff = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
      if (diff !== 0) return diff;
    } else if (sortBy === "title") {
      return (a.title || "").localeCompare(b.title || "");
    }
    return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
  });
}

export function countVaultCategories(items) {
  const counts = { all: items.length };
  for (const key of VAULT_CATEGORIES) counts[key] = 0;
  for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1;
  return counts;
}
