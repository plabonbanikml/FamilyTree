// Client-safe navigation for known notification kinds. No stored URL is trusted.
export function notificationHref(item) {
  if (!item.kind) return item.href;
  const space = encodeURIComponent(item.space.id);
  if (item.kind === "FAMILY_INVITATION") return "/family-tree?action=join";
  if (item.kind === "JOIN_APPROVED") return "/family-tree";
  if (item.kind === "JOIN_REQUEST" || item.kind === "OWNERSHIP_TRANSFERRED") return `/family-tree?space=${space}&view=access`;
  if (item.kind === "CLAIM_REQUEST" || item.kind === "RELATIONSHIP_PROPOSAL") return `/family-tree?space=${space}&view=review`;
  return `/family-tree?space=${space}`;
}
