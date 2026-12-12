import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { createFamilyNotifications } from "@/features/notifications/server";

export const FamilyAccessError = HttpError;

export async function assertSpaceAccess(db, spaceId, userId, roles = null) {
  const membership = await db.membership.findUnique({ where: { spaceId_userId: { spaceId, userId } } });
  if (!membership || membership.status !== "ACTIVE") throw new FamilyAccessError("notFound", 404);
  if (roles && !roles.includes(membership.role)) throw new FamilyAccessError("forbidden", 403);
  return membership;
}

export async function listFamilySpaces(userId) {
  const db = getPrisma();
  return db.familySpace.findMany({
    where: { memberships: { some: { userId, status: "ACTIVE" } } },
    select: { id: true, name: true, lang: true, graphRevision: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function listMyMemberships(userId) {
  const db = getPrisma();
  return db.membership.findMany({ where: { userId },
    select: { spaceId: true, role: true, status: true, updatedAt: true,
      space: { select: { name: true, lang: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function listSpaceMemberships(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  return db.membership.findMany({ where: { spaceId },
    select: { userId: true, role: true, status: true, createdAt: true,
      user: { select: { displayName: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function createFamilySpace(userId, input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const selfName = typeof input?.selfName === "string" ? input.selfName.trim() : "";
  const lang = input?.lang === "bn" ? "bn" : "en";
  if (!name || name.length > 80 || !selfName || selfName.length > 120) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new FamilyAccessError("unauthorized", 401);
    const space = await tx.familySpace.create({ data: {
      name, lang, ownerId: userId,
      memberships: { create: { userId, role: "OWNER", status: "ACTIVE" } },
      persons: { create: { name: selfName, lang, status: "PUBLISHED", linkedUserId: userId, createdById: userId } },
    }, select: { id: true, name: true, lang: true, createdAt: true } });
    await tx.auditEvent.create({ data: { spaceId: space.id, actorId: userId, action: "spaceCreated" } });
    return space;
  });
}

export async function transferFamilyOwnership(actorId, spaceId, targetUserId) {
  if (typeof targetUserId !== "string" || targetUserId.length > 36 || targetUserId === actorId) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER"]);
    const target = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId: targetUserId } } });
    if (!target || target.status !== "ACTIVE") throw new FamilyAccessError("invalidTransition", 409);
    const changed = await tx.familySpace.updateMany({ where: { id: spaceId, ownerId: actorId }, data: { ownerId: targetUserId } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await tx.membership.update({ where: { id: target.id }, data: { role: "OWNER" } });
    await tx.membership.update({ where: { spaceId_userId: { spaceId, userId: actorId } }, data: { role: "ADMIN" } });
    await createFamilyNotifications(tx, { recipientIds: [targetUserId], spaceId, kind: "OWNERSHIP_TRANSFERRED" });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "ownershipTransferred", detail: { targetUserId } } });
    return { spaceId, ownerId: targetUserId };
  }, { isolationLevel: "Serializable" });
}
