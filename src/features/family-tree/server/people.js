import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";
import { parsePersonDetails } from "@/features/family-tree/domain/personDetails";
import { validateRelationship } from "@/features/family-tree/domain/relationships";

const FROM_DB_TYPE = {
  PARENT: "parent",
  ADOPTIVE_PARENT: "adoptiveParent",
  STEP_PARENT: "stepParent",
  PARTNER: "partner",
  GUARDIAN: "guardian",
  REPORTED_SIBLING: "reportedSibling",
  REPORTED_RELATIVE: "reportedRelative",
};

const TO_DB_TYPE = {
  parent: "PARENT",
  adoptiveParent: "ADOPTIVE_PARENT",
  partner: "PARTNER",
  reportedSibling: "REPORTED_SIBLING",
};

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

export async function quickAddPerson(userId, spaceId, body) {
  const db = getPrisma();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) throw new HttpError("invalidInput", 400);

  const gender = ["male", "female"].includes(body.gender) ? body.gender : null;
  let details;
  try {
    details = parsePersonDetails({
      birthYear: body.birthYear,
      deathYear: body.deathYear,
      isDeceased: body.isDeceased,
      biography: body.biography,
    });
  } catch {
    throw new HttpError("invalidInput", 400);
  }
  const targetPersonId =
    typeof body.targetPersonId === "string" && body.targetPersonId
      ? body.targetPersonId
      : null;
  const linkedUserId =
    typeof body.linkedUserId === "string" && body.linkedUserId.trim()
      ? body.linkedUserId.trim()
      : null;
  if (linkedUserId && linkedUserId.length > 36) throw new HttpError("invalidInput", 400);
  const relation = String(body.relation || "none");
  if (
    !["none", "parent", "child", "partner", "sibling"].includes(relation) ||
    (relation !== "none" && !targetPersonId)
  ) {
    throw new HttpError("invalidInput", 400);
  }

  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId, ["OWNER", "ADMIN"]);
    if (linkedUserId) {
      const member = await tx.membership.findUnique({
        where: { spaceId_userId: { spaceId, userId: linkedUserId } },
        select: { status: true },
      });
      if (!member || member.status !== "ACTIVE") throw new HttpError("notFound", 404);
      const existingLinked = await tx.person.findFirst({
        where: { spaceId, linkedUserId },
        select: { id: true },
      });
      if (existingLinked) throw new HttpError("duplicateClaim", 409);
    }
    const target =
      targetPersonId && relation !== "none"
        ? await tx.person.findFirst({
            where: { id: targetPersonId, spaceId, status: "PUBLISHED" },
            select: { id: true },
          })
        : null;
    if (relation !== "none" && !target) throw new HttpError("notFound", 404);

    const uid = `FT-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
    const person = await tx.person.create({
      data: {
        spaceId,
        createdById: userId,
        linkedUserId,
        uid,
        name,
        gender,
        lang: /[\u0980-\u09ff]/.test(name) ? "bn" : "en",
        status: "PUBLISHED",
        ...details,
      },
    });

    const proposedEdges = [];
    if (target) {
      if (relation === "parent") {
        proposedEdges.push({ from: person.id, to: target.id, type: "parent" });
      } else if (relation === "child") {
        proposedEdges.push({ from: target.id, to: person.id, type: "parent" });
      } else if (relation === "partner") {
        proposedEdges.push({ from: target.id, to: person.id, type: "partner" });
      } else if (relation === "sibling") {
        const parentLinks = await tx.relationship.findMany({
          where: {
            spaceId,
            toPersonId: target.id,
            type: { in: ["PARENT", "ADOPTIVE_PARENT"] },
          },
        });
        if (parentLinks.length > 0) {
          for (const link of parentLinks) {
            proposedEdges.push({
              from: link.fromPersonId,
              to: person.id,
              type: FROM_DB_TYPE[link.type],
            });
          }
        } else {
          proposedEdges.push({
            from: target.id,
            to: person.id,
            type: "reportedSibling",
          });
        }
      }
    }

    if (proposedEdges.length) {
      const [people, relationships] = await Promise.all([
        tx.person.findMany({
          where: { spaceId, status: "PUBLISHED" },
          select: { id: true },
        }),
        tx.relationship.findMany({
          where: { spaceId },
          select: { id: true, fromPersonId: true, toPersonId: true, type: true },
        }),
      ]);
      const graph = {
        persons: people.map(({ id }) => ({ id, draft: false })),
        relationships: relationships.map((edge) => ({
          id: edge.id,
          from: edge.fromPersonId,
          to: edge.toPersonId,
          type: FROM_DB_TYPE[edge.type],
        })),
      };
      for (const edge of proposedEdges) {
        const error = validateRelationship(graph, edge);
        if (error) throw new HttpError(error, 400);
        graph.relationships.push({
          ...edge,
          id: `new-${graph.relationships.length}`,
        });
        await tx.relationship.create({
          data: {
            spaceId,
            fromPersonId: edge.from,
            toPersonId: edge.to,
            type: TO_DB_TYPE[edge.type],
          },
        });
      }
    }

    await tx.familySpace.update({
      where: { id: spaceId },
      data: { graphRevision: { increment: 1 } },
    });
    await tx.auditEvent.create({
      data: {
        spaceId,
        actorId: userId,
        action: "quickAddPerson",
        detail: { personId: person.id, relation },
      },
    });

    return { person, relationshipsCreated: proposedEdges.length };
  });
}
