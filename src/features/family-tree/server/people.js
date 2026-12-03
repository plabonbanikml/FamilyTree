import "server-only";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";

export async function listPersonClaims(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  return db.personClaim.findMany({ where: { spaceId },
    select: { id: true, personId: true, userId: true, status: true, createdAt: true, reviewedAt: true,
      user: { select: { displayName: true } } },
    orderBy: { createdAt: "desc" }, take: 100,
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
    const person = await tx.person.findFirst({ where: { id: personId, spaceId, status: "PUBLISHED", linkedUserId: null } });
    if (!person) throw new FamilyAccessError("notFound", 404);
    const [alreadyLinked, pending] = await Promise.all([
      tx.person.findFirst({ where: { spaceId, linkedUserId: actorId }, select: { id: true } }),
      tx.personClaim.findFirst({ where: { spaceId, status: "PENDING", OR: [{ personId }, { userId: actorId }] }, select: { id: true } }),
    ]);
    if (alreadyLinked || pending) throw new FamilyAccessError("duplicateClaim", 409);
    const claim = await tx.personClaim.create({ data: { spaceId, personId, userId: actorId }, select: { id: true, status: true } });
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
      const alreadyLinked = await tx.person.findFirst({ where: { spaceId, linkedUserId: claim.userId }, select: { id: true } });
      if (alreadyLinked) throw new FamilyAccessError("duplicateClaim", 409);
      const changed = await tx.person.updateMany({ where: { id: claim.personId, spaceId, linkedUserId: null, status: "PUBLISHED" },
        data: { linkedUserId: claim.userId, revision: { increment: 1 } } });
      if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    }
    const changed = await tx.personClaim.updateMany({ where: { id: claimId, spaceId, status: "PENDING" }, data: {
      status: decision.toUpperCase(), reviewedById: actorId, reviewedAt: new Date(),
    } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "claimReviewed", detail: { claimId, decision } } });
    return { claimId, status: decision };
  }, { isolationLevel: "Serializable" });
}
