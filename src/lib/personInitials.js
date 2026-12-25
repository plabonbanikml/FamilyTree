export function derivePersonInitials(person, fallback = "?") {
  if (typeof person?.initials === "string" && person.initials.trim()) {
    return person.initials.trim().slice(0, 2).toUpperCase();
  }
  const rawName = person?.name || person?.displayName || "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) return fallback;
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getInitials(name, fallback = "?") {
  return derivePersonInitials({ name }, fallback);
}
