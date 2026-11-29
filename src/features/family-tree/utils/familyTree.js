export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;

export function clampZoom(value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function fitTransform(width, height, canvasWidth = 900, canvasHeight = 650) {
  const scale = clampZoom(Math.min((width - 24) / canvasWidth, (height - 24) / canvasHeight, 1));
  return { scale, x: (width - canvasWidth * scale) / 2, y: (height - canvasHeight * scale) / 2 };
}

export function normalizeUid(value) {
  return value.trim().toUpperCase();
}

export function createInvitation({ uid, relationship, directory, existing, selfUid }) {
  const normalized = normalizeUid(uid);
  if (!normalized) return { ok: false, reason: "uidRequired" };
  if (!/^FT-[A-Z0-9-]{3,24}$/.test(normalized)) return { ok: false, reason: "invalidUid" };
  if (!relationship) return { ok: false, reason: "relationshipRequired" };
  if (normalized === selfUid) return { ok: false, reason: "selfInvite" };
  const recipient = directory.find((person) => person.uid === normalized);
  if (!recipient) return { ok: false, reason: "notFound" };
  if (existing.some((item) => item.uid === normalized && item.status !== "declined")) {
    return { ok: false, reason: "duplicate" };
  }
  return {
    ok: true,
    invitation: {
      id: `invite-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      uid: normalized,
      name: recipient.name,
      relationship,
      status: "pending",
    },
  };
}

export function updateInvitationStatus(invitations, id, nextStatus) {
  if (!["accepted", "declined"].includes(nextStatus)) return invitations;
  return invitations.map((item) => item.id === id && item.status === "pending"
    ? { ...item, status: nextStatus }
    : item);
}
