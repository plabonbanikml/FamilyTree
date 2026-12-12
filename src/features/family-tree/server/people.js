import "server-only";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";

export async function listPersonClaims(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  return db.personClaim.findMany({ where: { spaceId, status: "PENDING" },
    select: { id: true, personId: true, userId: true, status: true, createdAt: true, reviewedAt: true,
      user: { select: { displayName: true } }, person: { select: { name: true, lang: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function publishPerson(actorId, spaceId, personId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const changed = await tx.person.updateMany({ where: { id: personId, spaceId, status: "DRAFT" },
      data: { status: "PUBLISHED", revision: { increment: 1 } } });
    if (changed.count !== 1) throw new FamilyAccessError("invalidTransition", 409);
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "personPublished", detail: { personId } } });
    return { personId, status: "PUBLISHED" };
  });
}

export async function requestPersonClaim(actorId, spaceId, personId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId);
    const person = await tx.person.findFirst({ where: { id: personId, spaceId, status: "PUBLISHED", visibility: "FAMILY", linkedUserId: null } });
    if (!person) throw new FamilyAccessError("notFound", 404);
    const [alreadyLinked, pending] = await Promise.all([
      tx.person.findFirst({ where: { spaceId, linkedUserId: actorId }, select: { id: true } }),
      tx.personClaim.findFirst({ where: { spaceId, status: "PENDING", OR: [{ personId }, { userId: actorId }] }, select: { id: true } }),
    ]);
    if (alreadyLinked || pending) throw new FamilyAccessError("duplicateClaim", 409);
    const claim = await tx.personClaim.create({ data: { spaceId, personId, userId: actorId }, select: { id: true, status: true } });
    const reviewers = await tx.membership.findMany({ where: { spaceId, status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] }, userId: { not: actorId } }, select: { userId: true } });
    await createFamilyNotifications(tx, { recipientIds: reviewers.map((item) => item.userId), spaceId,
      kind: "CLAIM_REQUEST", subjectId: claim.id, actionRequired: true });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "claimRequested", detail: { claimId: claim.id } } });
    return claim;
  }, { isolationLevel: "Serializable" });
}

export async function reviewPersonClaim(actorId, spaceId, claimId, decision) {
  if (!["confirmed", "declined"].includes(decision)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const claim = await tx.personClaim.findFirst({ where: { id: claimId, spaceId, status: "PENDING" } });
    if (!claim) throw new FamilyAccessError("notFound", 404);
    if (claim.userId === actorId) throw new FamilyAccessError("forbidden", 403);
    if (decision === "confirmed") {
      await assertSpaceAccess(tx, spaceId, claim.userId);
      const person = await tx.person.findFirst({ where: { id: claim.personId, spaceId, status: "PUBLISHED", visibility: "FAMILY", linkedUserId: null }, select: { id: true } });
      if (!person) throw new FamilyAccessError("conflict", 409);
      const alreadyLinked = await tx.person.findFirst({ where: { spaceId, linkedUserId: claim.userId }, select: { id: true } });
      if (alreadyLinked) throw new FamilyAccessError("duplicateClaim", 409);
      const changed = await tx.person.updateMany({ where: { id: claim.personId, spaceId, linkedUserId: null, status: "PUBLISHED", visibility: "FAMILY" },
        data: { linkedUserId: claim.userId, revision: { increment: 1 } } });
      if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    }
    const changed = await tx.personClaim.updateMany({ where: { id: claimId, spaceId, status: "PENDING" }, data: {
      status: decision.toUpperCase(), reviewedById: actorId, reviewedAt: new Date(),
    } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await resolveFamilyNotifications(tx, { spaceId, kind: "CLAIM_REQUEST", subjectId: claimId });
    await createFamilyNotifications(tx, { recipientIds: [claim.userId], spaceId,
      kind: decision === "confirmed" ? "CLAIM_CONFIRMED" : "CLAIM_DECLINED", subjectId: claimId });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "claimReviewed", detail: { claimId, decision } } });
    return { claimId, status: decision };
  }, { isolationLevel: "Serializable" });
}
