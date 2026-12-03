import "server-only";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";
import { validateRelationship } from "../domain/relationships";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";

const TO_DB_TYPE = {
  parent: "PARENT", partner: "PARTNER", guardian: "GUARDIAN",
  reportedSibling: "REPORTED_SIBLING", reportedRelative: "REPORTED_RELATIVE",
};
const FROM_DB_TYPE = Object.fromEntries(Object.entries(TO_DB_TYPE).map(([key, value]) => [value, key]));

function safePerson(person) {
  return { id: person.id, uid: person.uid || "", name: person.name, lang: person.lang,
    accountId: person.linkedUserId, linked: Boolean(person.linkedUserId), draft: person.status === "DRAFT", revision: person.revision };
}

function safeEdge(edge) {
  return { id: edge.id, from: edge.fromPersonId, to: edge.toPersonId, type: FROM_DB_TYPE[edge.type] };
}

async function graphForValidation(db, spaceId) {
  const [persons, relationships] = await Promise.all([
    db.person.findMany({ where: { spaceId }, select: { id: true, status: true } }),
    db.relationship.findMany({ where: { spaceId }, select: { id: true, fromPersonId: true, toPersonId: true, type: true } }),
  ]);
  return { persons: persons.map((person) => ({ id: person.id, draft: person.status === "DRAFT" })),
    relationships: relationships.map(safeEdge) };
}

export async function getFamilyTree(userId, spaceId) {
  const db = getPrisma();
  const membership = await assertSpaceAccess(db, spaceId, userId);
  const canReview = ["OWNER", "ADMIN"].includes(membership.role);
  const space = await db.familySpace.findUnique({ where: { id: spaceId },
    select: { id: true, name: true, lang: true, ownerId: true, graphRevision: true,
      persons: { where: canReview ? undefined : { OR: [{ status: "PUBLISHED" }, { createdById: userId }] }, orderBy: { createdAt: "asc" }, select: { id: true, uid: true, name: true, lang: true, status: true, revision: true, linkedUserId: true } },
      relationships: { select: { id: true, fromPersonId: true, toPersonId: true, type: true } },
      proposals: { where: canReview ? undefined : { proposedById: userId }, orderBy: { createdAt: "desc" }, take: 100,
        select: { id: true, fromPersonId: true, toPersonId: true, type: true, operation: true, replacesId: true, status: true, baseRevision: true } },
      claims: { where: { userId }, orderBy: { createdAt: "desc" }, take: 100,
        select: { id: true, personId: true, status: true, createdAt: true } },
    } });
  if (!space) throw new FamilyAccessError("notFound", 404);
  return { id: space.id, name: space.name, lang: space.lang, ownerId: space.ownerId,
    role: membership.role, graphRevision: space.graphRevision,
    persons: space.persons.map((person) => ({ ...safePerson(person),
      accountId: canReview || person.linkedUserId === userId ? person.linkedUserId : null })),
    relationships: space.relationships.map(safeEdge),
    myClaims: space.claims,
    proposals: space.proposals.map((item) => ({ id: item.id,
      edge: { from: item.fromPersonId, to: item.toPersonId, type: FROM_DB_TYPE[item.type] },
      operation: item.operation.toLowerCase(), replacesId: item.replacesId,
      status: item.status.toLowerCase(), baseRevision: item.baseRevision })) };
}

export async function addPerson(userId, spaceId, input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 120) throw new FamilyAccessError("invalidInput");
  const lang = input?.lang === "bn" ? "bn" : "en";
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId);
    const person = await tx.person.create({ data: { spaceId, name, lang, status: "DRAFT", createdById: userId } });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "personDrafted", detail: { personId: person.id } } });
    return safePerson(person);
  });
}

export async function renamePerson(userId, spaceId, personId, input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const revision = input?.revision;
  if (!name || name.length > 120 || !Number.isSafeInteger(revision) || revision < 0) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const membership = await assertSpaceAccess(tx, spaceId, userId);
    const person = await tx.person.findFirst({ where: { id: personId, spaceId } });
    if (!person) throw new FamilyAccessError("notFound", 404);
    if (!["OWNER", "ADMIN"].includes(membership.role) && person.linkedUserId !== userId && !(person.status === "DRAFT" && person.createdById === userId)) throw new FamilyAccessError("forbidden", 403);
    const changed = await tx.person.updateMany({ where: { id: personId, spaceId, revision }, data: {
      name, lang: /[\u0980-\u09ff]/.test(name) ? "bn" : "en", revision: { increment: 1 },
    } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "personEdited", detail: { personId } } });
    return safePerson(await tx.person.findUnique({ where: { id: personId } }));
  });
}

export async function proposeRelationship(userId, spaceId, input) {
  const { from, to, type, replacesId = null, operation = "upsert" } = input || {};
  if (!TO_DB_TYPE[type] || !["upsert", "remove"].includes(operation) ||
    typeof from !== "string" || typeof to !== "string" || (replacesId !== null && typeof replacesId !== "string"))
    throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId);
    const space = await tx.familySpace.findUnique({ where: { id: spaceId }, select: { graphRevision: true } });
    const graph = await graphForValidation(tx, spaceId);
    if (replacesId && !graph.relationships.some((item) => item.id === replacesId)) throw new FamilyAccessError("conflict", 409);
    if (operation === "remove" && !replacesId) throw new FamilyAccessError("invalidInput");
    if (operation === "remove") {
      const existing = graph.relationships.find((item) => item.id === replacesId);
      if (existing.from !== from || existing.to !== to || existing.type !== type) throw new FamilyAccessError("conflict", 409);
    }
    const error = operation === "remove" ? null : validateRelationship(graph, { from, to, type }, replacesId);
    if (error) throw new FamilyAccessError(error);
    const proposal = await tx.relationshipProposal.create({ data: {
      spaceId, fromPersonId: from, toPersonId: to, type: TO_DB_TYPE[type],
      operation: operation.toUpperCase(), replacesId, baseRevision: space.graphRevision, proposedById: userId,
    }, select: { id: true, status: true, baseRevision: true } });
    const reviewers = await tx.membership.findMany({ where: { spaceId, status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] }, userId: { not: userId } }, select: { userId: true } });
    await createFamilyNotifications(tx, { recipientIds: reviewers.map((item) => item.userId), spaceId,
      kind: "RELATIONSHIP_PROPOSAL", subjectId: proposal.id, actionRequired: true });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "relationshipProposed", detail: { proposalId: proposal.id } } });
    return proposal;
  });
}

export async function reviewRelationshipProposal(userId, spaceId, proposalId, decision) {
  if (!["confirmed", "declined"].includes(decision)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId, ["OWNER", "ADMIN"]);
    const proposal = await tx.relationshipProposal.findFirst({ where: { id: proposalId, spaceId, status: "PENDING" } });
    if (!proposal) throw new FamilyAccessError("notFound", 404);
    if (decision === "confirmed") {
      const graph = await graphForValidation(tx, spaceId);
      const replaced = graph.relationships.find((item) => item.id === proposal.replacesId);
      if (proposal.replacesId && !replaced) throw new FamilyAccessError("conflict", 409);
      const edge = { from: proposal.fromPersonId, to: proposal.toPersonId, type: FROM_DB_TYPE[proposal.type] };
      if (proposal.operation === "REMOVE" && (replaced.from !== edge.from || replaced.to !== edge.to || replaced.type !== edge.type)) throw new FamilyAccessError("conflict", 409);
      if (proposal.operation === "UPSERT") {
        const error = validateRelationship(graph, edge, proposal.replacesId);
        if (error) throw new FamilyAccessError(error);
      }
      const updated = await tx.familySpace.updateMany({ where: { id: spaceId, graphRevision: proposal.baseRevision }, data: { graphRevision: { increment: 1 } } });
      if (updated.count !== 1) throw new FamilyAccessError("conflict", 409);
      if (proposal.replacesId) await tx.relationship.delete({ where: { id: proposal.replacesId } });
      if (proposal.operation === "UPSERT") await tx.relationship.create({ data: {
        spaceId, fromPersonId: edge.from, toPersonId: edge.to, type: proposal.type,
      } });
    }
    const reviewed = await tx.relationshipProposal.updateMany({ where: { id: proposalId, spaceId, status: "PENDING" }, data: {
      status: decision.toUpperCase(), reviewedById: userId, reviewedAt: new Date(),
    } });
    if (reviewed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await resolveFamilyNotifications(tx, { spaceId, kind: "RELATIONSHIP_PROPOSAL", subjectId: proposalId });
    await createFamilyNotifications(tx, { recipientIds: [proposal.proposedById], spaceId,
      kind: decision === "confirmed" ? "RELATIONSHIP_CONFIRMED" : "RELATIONSHIP_DECLINED", subjectId: proposalId });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "relationshipReviewed", detail: { proposalId, decision } } });
    return { id: proposalId, status: decision };
  });
}
