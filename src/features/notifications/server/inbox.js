import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";

const PREFERENCE_BY_KIND = {
  FAMILY_INVITATION: "familyInvitationAlerts",
  INVITATION_REVOKED: "familyInvitationAlerts",
  INVITATION_ACCEPTED: "familyInvitationAlerts",
  INVITATION_DECLINED: "familyInvitationAlerts",
  JOIN_REQUEST: "familyReviewAlerts",
  JOIN_APPROVED: "familyReviewAlerts",
  JOIN_DECLINED: "familyReviewAlerts",
  MEMBERSHIP_REVOKED: "familyReviewAlerts",
  CLAIM_REQUEST: "familyReviewAlerts",
  CLAIM_CONFIRMED: "familyReviewAlerts",
  CLAIM_DECLINED: "familyReviewAlerts",
  RELATIONSHIP_PROPOSAL: "familyReviewAlerts",
  RELATIONSHIP_CONFIRMED: "familyReviewAlerts",
  RELATIONSHIP_DECLINED: "familyReviewAlerts",
  OWNERSHIP_TRANSFERRED: null,
  VAULT_ROLE_ASSIGNED: null,
  VAULT_ROLE_DECLINED: null,
  VAULT_PASSING_REPORTED: null,
  VAULT_RELEASED: null,
  EMERGENCY_ALERT_CREATED: null,
  EMERGENCY_BRIDGE_ALERT: null,
  ROOM_CALL_STARTED: null,
};

// Called inside the owning feature's transaction, so a family action and its inbox event commit together.
export async function createFamilyNotifications(tx, { recipientIds, spaceId, kind, subjectId = null, actionRequired = false, expiresAt = null }) {
  if (!(kind in PREFERENCE_BY_KIND)) throw new Error(`Unsupported notification kind: ${kind}`);
  const ids = [...new Set(recipientIds)].filter(Boolean);
  if (!ids.length) return;
  const preference = PREFERENCE_BY_KIND[kind];
  const settings = preference ? await tx.userSettings.findMany({ where: { userId: { in: ids } },
    select: { userId: true, familyInvitationAlerts: true, familyReviewAlerts: true } }) : [];
  const byUser = new Map(settings.map((item) => [item.userId, item]));
  const recipients = ids.filter((id) => !preference || byUser.get(id)?.[preference] !== false);
  if (!recipients.length) return;
  const existing = await tx.notification.findMany({
    where: {
      recipientId: { in: recipients },
      spaceId,
      kind,
      subjectId,
      resolvedAt: null,
    },
    select: { recipientId: true },
  });
  const alreadyNotified = new Set(existing.map((item) => item.recipientId));
  const newRecipients = recipients.filter((recipientId) => !alreadyNotified.has(recipientId));
  if (!newRecipients.length) return;
  await tx.notification.createMany({ data: newRecipients.map((recipientId) => ({
    recipientId, spaceId, kind, subjectId, actionRequired, expiresAt,
  })) });
}

export async function resolveFamilyNotifications(tx, { spaceId, kind, subjectId }) {
  await tx.notification.updateMany({ where: { spaceId, kind, subjectId, resolvedAt: null }, data: { resolvedAt: new Date() } });
}

export async function listNotifications(userId, offset = 0) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000) throw new HttpError("invalidInput", 400);
  const db = getPrisma();
  const now = new Date();
  const where = { recipientId: userId };
  const [items, total, unreadCount, attentionCount] = await Promise.all([
    db.notification.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: offset, take: 30,
      select: { id: true, kind: true, subjectId: true, actionRequired: true, readAt: true,
        resolvedAt: true, expiresAt: true, createdAt: true,
        space: { select: { id: true, name: true, lang: true } } } }),
    db.notification.count({ where }),
    db.notification.count({ where: { ...where, readAt: null } }),
    db.notification.count({ where: { ...where, actionRequired: true, resolvedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
  ]);
  return { items: items.map((item) => ({ ...item,
    needsAction: item.actionRequired && !item.resolvedAt && (!item.expiresAt || item.expiresAt > now),
  })), unreadCount, attentionCount, hasMore: offset + items.length < total };
}

export async function markNotificationRead(userId, notificationId) {
  if (typeof notificationId !== "string" || notificationId.length !== 36) throw new HttpError("notFound", 404);
  const db = getPrisma();
  const item = await db.notification.findFirst({ where: { id: notificationId, recipientId: userId }, select: { readAt: true } });
  if (!item) throw new HttpError("notFound", 404);
  if (!item.readAt) await db.notification.updateMany({ where: { id: notificationId, recipientId: userId, readAt: null }, data: { readAt: new Date() } });
  return { id: notificationId, read: true };
}

export async function markAllNotificationsRead(userId) {
  const changed = await getPrisma().notification.updateMany({ where: { recipientId: userId, readAt: null }, data: { readAt: new Date() } });
  return { changed: changed.count };
}
