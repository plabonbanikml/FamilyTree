import "server-only";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";
import { planPersonMerge } from "../domain/merge";
import { randomUUID } from "node:crypto";

const TYPES = { PARENT: "parent", ADOPTIVE_PARENT: "adoptiveParent", STEP_PARENT: "stepParent", PARTNER: "partner", GUARDIAN: "guardian", REPORTED_SIBLING: "reportedSibling", REPORTED_RELATIVE: "reportedRelative" };

export async function listReversibleMerges(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  const events = await db.auditEvent.findMany({ where: { spaceId, action: { in: ["peopleMerged", "peopleMergeUndone"] } }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, action: true, detail: true, createdAt: true } });
  const undone = new Set(events.filter((event) => event.action === "peopleMergeUndone").map((event) => event.detail?.mergeEventId));
  const merges = events.filter((event) => event.action === "peopleMerged" && event.detail?.undoVersion === 1 && !undone.has(event.id)).slice(0, 20);
  const personIds = [...new Set(merges.flatMap((event) => [event.detail.sourceId, event.detail.targetId]))];
  const [space, people] = await Promise.all([
    db.familySpace.findUnique({ where: { id: spaceId }, select: { graphRevision: true } }),
    db.person.findMany({ where: { spaceId, id: { in: personIds } }, select: { id: true, name: true, lang: true, status: true, revision: true, mergedIntoId: true } }),
  ]);
  const byId = new Map(people.map((person) => [person.id, person]));
  return merges.filter((event) => {
    const source = byId.get(event.detail.sourceId);
    const target = byId.get(event.detail.targetId);
    return space?.graphRevision === event.detail.graphRevisionAfter && source?.status === "MERGED" &&
      source.mergedIntoId === target?.id && source.revision === event.detail.sourceRevisionAfter &&
      target?.status === "PUBLISHED" && target.revision === event.detail.targetRevisionAfter;
  }).map((event) => ({ id: event.id,
    source: { id: event.detail.sourceId, name: byId.get(event.detail.sourceId).name, lang: byId.get(event.detail.sourceId).lang },
    target: { id: event.detail.targetId, name: byId.get(event.detail.targetId).name, lang: byId.get(event.detail.targetId).lang },
    createdAt: event.createdAt }));
}

export async function undoPeopleMerge(actorId, spaceId, mergeEventId) {
  if (typeof mergeEventId !== "string" || !/^[0-9a-f-]{36}$/i.test(mergeEventId)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const event = await tx.auditEvent.findFirst({ where: { id: mergeEventId, spaceId, action: "peopleMerged" } });
    const detail = event?.detail;
    if (detail?.undoVersion !== 1 || !Array.isArray(detail.removedEdges) || !Array.isArray(detail.createdEdgeIds)) throw new FamilyAccessError("mergeUndoUnavailable", 409);
    const [space, source, target, alreadyUndone, pendingProposals, pendingClaims] = await Promise.all([
      tx.familySpace.findUnique({ where: { id: spaceId }, select: { graphRevision: true } }),
      tx.person.findFirst({ where: { id: detail.sourceId, spaceId } }),
      tx.person.findFirst({ where: { id: detail.targetId, spaceId } }),
      tx.auditEvent.count({ where: { spaceId, action: "peopleMergeUndone", detail: { path: "$.mergeEventId", equals: mergeEventId } } }),
      tx.relationshipProposal.count({ where: { spaceId, status: "PENDING", OR: [{ fromPersonId: detail.sourceId }, { toPersonId: detail.sourceId }, { fromPersonId: detail.targetId }, { toPersonId: detail.targetId }] } }),
      tx.personClaim.count({ where: { spaceId, status: "PENDING", personId: { in: [detail.sourceId, detail.targetId] } } }),
    ]);
    if (alreadyUndone || !space || !source || !target || space.graphRevision !== detail.graphRevisionAfter ||
      source.status !== "MERGED" || source.mergedIntoId !== target.id || source.revision !== detail.sourceRevisionAfter ||
      target.status !== "PUBLISHED" || target.revision !== detail.targetRevisionAfter || pendingProposals || pendingClaims) throw new FamilyAccessError("mergeUndoUnavailable", 409);
    const created = await tx.relationship.findMany({ where: { spaceId, id: { in: detail.createdEdgeIds } }, select: { id: true } });
    if (created.length !== detail.createdEdgeIds.length) throw new FamilyAccessError("mergeUndoUnavailable", 409);
    const changed = await tx.familySpace.updateMany({ where: { id: spaceId, graphRevision: detail.graphRevisionAfter }, data: { graphRevision: { increment: 1 } } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    if (created.length) await tx.relationship.deleteMany({ where: { spaceId, id: { in: detail.createdEdgeIds } } });
    if (detail.removedEdges.length) await tx.relationship.createMany({ data: detail.removedEdges.map((edge) => ({ id: edge.id, spaceId, fromPersonId: edge.fromPersonId, toPersonId: edge.toPersonId, type: edge.type })) });
    await tx.person.update({ where: { id: source.id }, data: { status: "PUBLISHED", mergedIntoId: null, revision: { increment: 1 } } });
    await tx.person.update({ where: { id: target.id }, data: { revision: { increment: 1 } } });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "peopleMergeUndone", detail: { mergeEventId, sourceId: source.id, targetId: target.id } } });
    return { sourceId: source.id, targetId: target.id };
  }, { isolationLevel: "Serializable" });
}

export async function findPossibleDuplicates(actorId, spaceId, personId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  const person = await db.person.findFirst({ where: { id: personId, spaceId, status: "PUBLISHED" }, select: { id: true, name: true, birthYear: true } });
  if (!person) throw new FamilyAccessError("notFound", 404);
  const candidates = await db.person.findMany({ where: { spaceId, status: "PUBLISHED", id: { not: personId }, name: { equals: person.name } },
    select: { id: true, name: true, lang: true, birthYear: true, linkedUserId: true, visibility: true, revision: true }, take: 30 });
  return candidates.filter((item) => !person.birthYear || !item.birthYear || item.birthYear === person.birthYear)
    .map((item) => ({ id: item.id, name: item.name, lang: item.lang, birthYear: item.birthYear, linked: Boolean(item.linkedUserId), visibility: item.visibility, revision: item.revision }));
}

export async function mergePeople(actorId, spaceId, input) {
  const { sourceId, targetId, sourceRevision, targetRevision } = input || {};
  if (typeof sourceId !== "string" || typeof targetId !== "string" || sourceId === targetId ||
    !Number.isSafeInteger(sourceRevision) || !Number.isSafeInteger(targetRevision)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const [source, target] = await Promise.all([
      tx.person.findFirst({ where: { id: sourceId, spaceId, status: "PUBLISHED", revision: sourceRevision } }),
      tx.person.findFirst({ where: { id: targetId, spaceId, status: "PUBLISHED", revision: targetRevision } }),
    ]);
    if (!source || !target) throw new FamilyAccessError("conflict", 409);
    if (source.linkedUserId) throw new FamilyAccessError("mergeLinkedSource", 409);
    if (source.name.trim().normalize("NFKC").toLocaleLowerCase() !== target.name.trim().normalize("NFKC").toLocaleLowerCase() ||
      (source.birthYear && target.birthYear && source.birthYear !== target.birthYear)) throw new FamilyAccessError("mergeConflict", 409);
    const [pendingClaims, pendingProposals, priorMerges, relationships, persons, space] = await Promise.all([
      tx.personClaim.count({ where: { spaceId, personId: sourceId, status: "PENDING" } }),
      tx.relationshipProposal.count({ where: { spaceId, status: "PENDING", OR: [{ fromPersonId: sourceId }, { toPersonId: sourceId }] } }),
      tx.person.count({ where: { spaceId, mergedIntoId: sourceId } }),
      tx.relationship.findMany({ where: { spaceId }, select: { id: true, fromPersonId: true, toPersonId: true, type: true } }),
      tx.person.findMany({ where: { spaceId, status: "PUBLISHED" }, select: { id: true } }),
      tx.familySpace.findUnique({ where: { id: spaceId }, select: { graphRevision: true } }),
    ]);
    if (pendingClaims || pendingProposals || priorMerges) throw new FamilyAccessError("mergeNeedsReview", 409);
    let plan;
    try { plan = planPersonMerge({ persons, relationships: relationships.map((edge) => ({ id: edge.id, from: edge.fromPersonId, to: edge.toPersonId, type: TYPES[edge.type] })) }, sourceId, targetId); }
    catch { throw new FamilyAccessError("mergeConflict", 409); }
    const changed = await tx.familySpace.updateMany({ where: { id: spaceId, graphRevision: space.graphRevision }, data: { graphRevision: { increment: 1 } } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    if (plan.removedIds.length) await tx.relationship.deleteMany({ where: { spaceId, id: { in: plan.removedIds } } });
    const createdEdges = plan.planned.map((edge) => ({
      id: randomUUID(), spaceId, fromPersonId: edge.from, toPersonId: edge.to, type: Object.keys(TYPES).find((key) => TYPES[key] === edge.type),
    }));
    if (createdEdges.length) await tx.relationship.createMany({ data: createdEdges });
    const hidden = await tx.person.updateMany({ where: { id: sourceId, spaceId, status: "PUBLISHED", revision: sourceRevision, linkedUserId: null }, data: {
      status: "MERGED", mergedIntoId: targetId, revision: { increment: 1 },
    } });
    if (hidden.count !== 1) throw new FamilyAccessError("conflict", 409);
    await tx.person.update({ where: { id: targetId }, data: { revision: { increment: 1 } } });
    const removedEdges = relationships.filter((edge) => plan.removedIds.includes(edge.id));
    const mergeEvent = await tx.auditEvent.create({ data: { spaceId, actorId, action: "peopleMerged", detail: {
      undoVersion: 1, sourceId, targetId, deduplicatedEdges: plan.duplicates,
      graphRevisionAfter: space.graphRevision + 1, sourceRevisionAfter: sourceRevision + 1, targetRevisionAfter: targetRevision + 1,
      removedEdges, createdEdgeIds: createdEdges.map((edge) => edge.id),
    } } });
    return { sourceId, targetId, mergeEventId: mergeEvent.id, deduplicatedEdges: plan.duplicates };
  }, { isolationLevel: "Serializable" });
}
