import "server-only";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "@/features/family-management/server";
import { validateRelationship } from "../domain/relationships";
import { parsePersonDetails } from "../domain/personDetails";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";

export const TO_DB_TYPE = {
  parent: "PARENT", adoptiveParent: "ADOPTIVE_PARENT", stepParent: "STEP_PARENT",
  partner: "PARTNER", guardian: "GUARDIAN",
  reportedSibling: "REPORTED_SIBLING", reportedRelative: "REPORTED_RELATIVE",
};
const FROM_DB_TYPE = Object.fromEntries(Object.entries(TO_DB_TYPE).map(([key, value]) => [value, key]));

function safePerson(person, viewerId) {
  const canSeeAvatar = person.status === "PUBLISHED" &&
    (person.linkedUserId === viewerId || person.linkedUser?.profile?.visibleToFamily);
  const avatar = canSeeAvatar && person.linkedUser?.profileImages?.find((item) => String(item.kind).toLowerCase() === "avatar");
  const customPhoto = canSeeAvatar
    ? person.linkedUser?.image ||
      (avatar ? `/api/profile/images/avatar?personId=${encodeURIComponent(person.id)}&v=${avatar.updatedAt.getTime()}` : null)
    : null;
  return { id: person.id, uid: person.uid || "", name: person.name, gender: person.gender || undefined, lang: person.lang,
    accountId: person.linkedUserId, linked: Boolean(person.linkedUserId), draft: person.status === "DRAFT", revision: person.revision,
    birthYear: person.birthYear, deathYear: person.deathYear, isDeceased: Boolean(person.isDeceased || person.deathYear), biography: person.biography, visibility: person.visibility,
    customPhoto };
}

export function safeEdge(edge) {
  return { id: edge.id, from: edge.fromPersonId, to: edge.toPersonId, type: FROM_DB_TYPE[edge.type] };
}

export function visiblePersonWhere(userId, canReview) {
  return canReview ? { status: "PUBLISHED" } : { status: "PUBLISHED", OR: [{ visibility: "FAMILY" }, { linkedUserId: userId }] };
}

function publicPerson(person, userId, canReview) {
  return { ...safePerson(person, userId), accountId: canReview || person.linkedUserId === userId ? person.linkedUserId : null };
}

const PERSON_SELECT = { id: true, uid: true, name: true, gender: true, lang: true, status: true, revision: true,
  linkedUserId: true, birthYear: true, deathYear: true, isDeceased: true, biography: true, visibility: true,
  linkedUser: { select: { image: true, profile: { select: { visibleToFamily: true } },
    profileImages: { select: { kind: true, updatedAt: true } } } } };
const EDGE_SELECT = { id: true, fromPersonId: true, toPersonId: true, type: true };
const TREE_HISTORY_ACTIONS = [
  "personDrafted", "personPublished", "quickAddPerson", "personEdited",
  "relationshipProposed", "relationshipReviewed", "claimRequested", "claimReviewed",
  "peopleMerged", "peopleMergeUndone", "gedcomImported",
];

async function graphForValidation(db, spaceId) {
  const [persons, relationships] = await Promise.all([
    db.person.findMany({ where: { spaceId, status: "PUBLISHED" }, select: { id: true, status: true } }),
    db.relationship.findMany({ where: { spaceId }, select: { id: true, fromPersonId: true, toPersonId: true, type: true } }),
  ]);
  return { persons: persons.map((person) => ({ id: person.id, draft: person.status === "DRAFT" })),
    relationships: relationships.map(safeEdge) };
}

async function closePendingPersonReviews(tx, spaceId, personId, { claims, proposals }) {
  const now = new Date();
  let cancelledClaims = 0;
  let cancelledProposals = 0;
  if (claims) {
    const pending = await tx.personClaim.findMany({ where: { spaceId, personId, status: "PENDING" }, select: { id: true, userId: true } });
    if (pending.length) {
      const changed = await tx.personClaim.updateMany({ where: { spaceId, personId, status: "PENDING" },
        data: { status: "DECLINED", reviewedAt: now } });
      if (changed.count !== pending.length) throw new FamilyAccessError("conflict", 409);
      await tx.notification.updateMany({ where: { spaceId, kind: "CLAIM_REQUEST", subjectId: { in: pending.map((item) => item.id) }, resolvedAt: null }, data: { resolvedAt: now } });
      for (const item of pending) await createFamilyNotifications(tx, { recipientIds: [item.userId], spaceId, kind: "CLAIM_DECLINED", subjectId: item.id });
      cancelledClaims = pending.length;
    }
  }
  if (proposals) {
    const pending = await tx.relationshipProposal.findMany({ where: { spaceId, status: "PENDING", OR: [
      { fromPersonId: personId }, { toPersonId: personId },
    ] }, select: { id: true, proposedById: true } });
    if (pending.length) {
      const changed = await tx.relationshipProposal.updateMany({ where: { spaceId, status: "PENDING", id: { in: pending.map((item) => item.id) } },
        data: { status: "DECLINED", reviewedAt: now } });
      if (changed.count !== pending.length) throw new FamilyAccessError("conflict", 409);
      await tx.notification.updateMany({ where: { spaceId, kind: "RELATIONSHIP_PROPOSAL", subjectId: { in: pending.map((item) => item.id) }, resolvedAt: null }, data: { resolvedAt: now } });
      for (const item of pending) await createFamilyNotifications(tx, { recipientIds: [item.proposedById], spaceId, kind: "RELATIONSHIP_DECLINED", subjectId: item.id });
      cancelledProposals = pending.length;
    }
  }
  return { cancelledClaims, cancelledProposals };
}

export async function getFamilyTree(userId, spaceId, requestedLimit = 200) {
  const db = getPrisma();
  const membership = await assertSpaceAccess(db, spaceId, userId);
  const canReview = ["OWNER", "ADMIN"].includes(membership.role);
  const limit = Number.isSafeInteger(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 2000)) : 200;
  const publishedWhere = visiblePersonWhere(userId, canReview);
  const space = await db.familySpace.findUnique({ where: { id: spaceId },
    select: { id: true, name: true, lang: true, ownerId: true, graphRevision: true,
      persons: { where: publishedWhere, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: limit, select: PERSON_SELECT },
      proposals: { where: { status: "PENDING", ...(canReview ? {} : { proposedById: userId }) }, orderBy: { createdAt: "asc" },
        select: { id: true, fromPersonId: true, toPersonId: true, type: true, operation: true, replacesId: true, status: true, baseRevision: true } },
      claims: { where: { userId, status: "PENDING" }, orderBy: { createdAt: "desc" },
        select: { id: true, personId: true, status: true, createdAt: true } },
      auditEvents: canReview && {
        where: { action: { in: TREE_HISTORY_ACTIONS } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 50,
        select: { id: true, action: true, createdAt: true },
      },
    } });
  if (!space) throw new FamilyAccessError("notFound", 404);
  const [totalPeople, drafts, myLinkedPerson, recentClaims, unplacedRaw] = await Promise.all([
    db.person.count({ where: { spaceId, ...publishedWhere } }),
    db.person.findMany({ where: { spaceId, status: "DRAFT", ...(canReview ? {} : { createdById: userId }) }, orderBy: { createdAt: "desc" }, select: PERSON_SELECT }),
    db.person.findFirst({ where: { spaceId, status: "PUBLISHED", linkedUserId: userId }, select: { id: true } }),
    db.personClaim.findMany({ where: { spaceId, userId, status: { not: "PENDING" } }, orderBy: { createdAt: "desc" },
      take: 100, select: { id: true, personId: true, status: true, createdAt: true } }),
    canReview
      ? db.membership.findMany({
          where: {
            spaceId,
            status: "ACTIVE",
            user: { linkedPersons: { none: { spaceId } } },
          },
          select: {
            userId: true,
            role: true,
            user: {
              select: {
                displayName: true,
                dateOfBirth: true,
                profile: { select: { showBirthday: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
  ]);
  const unplacedMembers = unplacedRaw.map((item) => ({
    userId: item.userId,
    displayName: item.user.displayName,
    role: item.role,
    birthYear:
      item.user.profile?.showBirthday && item.user.dateOfBirth
        ? item.user.dateOfBirth.getUTCFullYear()
        : null,
  }));
  const reviewIds = [...new Set([
    ...space.proposals.flatMap((proposal) => [proposal.fromPersonId, proposal.toPersonId]),
    ...space.claims.map((claim) => claim.personId),
  ])];
  const reviewPeople = reviewIds.length ? await db.person.findMany({ where: { spaceId, id: { in: reviewIds }, ...publishedWhere }, select: PERSON_SELECT }) : [];
  const persons = [...space.persons, ...drafts];
  const visibleIds = new Set([...persons, ...reviewPeople].map((person) => person.id));
  const treeIds = new Set(persons.map((person) => person.id));
  const relationships = treeIds.size ? await db.relationship.findMany({ where: { spaceId,
    fromPersonId: { in: [...treeIds] }, toPersonId: { in: [...treeIds] } }, select: EDGE_SELECT }) : [];
  return { id: space.id, name: space.name, lang: space.lang, ownerId: space.ownerId,
    role: membership.role, graphRevision: space.graphRevision, totalPeople, myLinkedPersonId: myLinkedPerson?.id || null,
    hasMorePeople: space.persons.length < totalPeople,
    unplacedMembers,
    persons: persons.map((person) => publicPerson(person, userId, canReview)),
    reviewPeople: reviewPeople.map((person) => ({ id: person.id, name: person.name, lang: person.lang })),
    relationships: relationships.map(safeEdge),
    audit: (space.auditEvents || []).map(({ id, action, createdAt }) => ({ id, action, time: createdAt })).reverse(),
    myClaims: [...space.claims, ...recentClaims].filter((claim) => visibleIds.has(claim.personId)),
    proposals: space.proposals.filter((item) => visibleIds.has(item.fromPersonId) && visibleIds.has(item.toPersonId)).map((item) => ({ id: item.id,
      edge: { from: item.fromPersonId, to: item.toPersonId, type: FROM_DB_TYPE[item.type] },
      operation: item.operation.toLowerCase(), replacesId: item.replacesId,
      status: item.status.toLowerCase(), baseRevision: item.baseRevision })) };
}

export async function searchFamilyPeople(userId, spaceId, query) {
  const db = getPrisma();
  const membership = await assertSpaceAccess(db, spaceId, userId);
  const term = typeof query === "string" ? query.trim() : "";
  if (term.length < 2 || term.length > 120) return [];
  const where = visiblePersonWhere(userId, ["OWNER", "ADMIN"].includes(membership.role));
  return db.person.findMany({ where: { spaceId, AND: [where, { OR: [{ name: { contains: term } }, { uid: { contains: term } }] }] },
    take: 8, orderBy: { createdAt: "asc" }, select: { id: true, name: true, lang: true, uid: true } });
}

export async function getFamilyBranch(userId, spaceId, focusId, direction) {
  if (typeof focusId !== "string" || !/^[0-9a-f-]{36}$/i.test(focusId) || !["all", "ancestors", "descendants"].includes(direction)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  const membership = await assertSpaceAccess(db, spaceId, userId);
  const canReview = ["OWNER", "ADMIN"].includes(membership.role);
  const visibleWhere = visiblePersonWhere(userId, canReview);
  const focus = await db.person.findFirst({ where: { id: focusId, spaceId, ...visibleWhere }, select: PERSON_SELECT });
  if (!focus) throw new FamilyAccessError("notFound", 404);
  const ids = new Set([focusId]);
  let frontier = [focusId];
  let truncated = false;
  let depth = 0;
  for (; frontier.length && ids.size < 200 && depth < 25; depth++) {
    const directional = direction === "ancestors" ? { toPersonId: { in: frontier } } : direction === "descendants" ? { fromPersonId: { in: frontier } } : { OR: [{ fromPersonId: { in: frontier } }, { toPersonId: { in: frontier } }] };
    const edges = await db.relationship.findMany({ where: { spaceId, ...(direction === "all" ? {} : { type: { in: ["PARENT", "ADOPTIVE_PARENT"] } }), ...directional }, select: EDGE_SELECT, take: 501 });
    if (edges.length > 500) truncated = true;
    const candidates = [...new Set(edges.flatMap((edge) => [edge.fromPersonId, edge.toPersonId]))].filter((id) => !ids.has(id));
    if (!candidates.length) break;
    const visible = await db.person.findMany({ where: { spaceId, id: { in: candidates }, ...visibleWhere }, select: { id: true }, take: 201 });
    if (visible.length > 200) truncated = true;
    frontier = visible.slice(0, 200 - ids.size).map((person) => person.id);
    for (const id of frontier) ids.add(id);
    if (visible.length > frontier.length) truncated = true;
  }
  if (frontier.length && (ids.size === 200 || depth === 25)) truncated = true;
  const [persons, relationships] = await Promise.all([
    db.person.findMany({ where: { spaceId, id: { in: [...ids] }, ...visibleWhere }, select: PERSON_SELECT }),
    db.relationship.findMany({ where: { spaceId, fromPersonId: { in: [...ids] }, toPersonId: { in: [...ids] } }, select: EDGE_SELECT }),
  ]);
  return { focusId, direction, truncated, persons: persons.map((person) => publicPerson(person, userId, canReview)), relationships: relationships.map(safeEdge) };
}

export async function addPerson(userId, spaceId, input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const gender = input?.gender;
  if (!name || name.length > 120 ||
    (gender !== undefined && gender !== null && gender !== "male" && gender !== "female"))
    throw new FamilyAccessError("invalidInput");
  const lang = input?.lang === "bn" ? "bn" : "en";
  let details;
  try { details = parsePersonDetails(input || {}); }
  catch { throw new FamilyAccessError("invalidInput"); }
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const membership = await assertSpaceAccess(tx, spaceId, userId);
    if (details.visibility === "RESTRICTED" && !["OWNER", "ADMIN"].includes(membership.role)) throw new FamilyAccessError("forbidden", 403);
    const person = await tx.person.create({ data: { spaceId, name, lang, status: "DRAFT", createdById: userId, ...details, ...(gender === undefined ? {} : { gender }) } });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "personDrafted", detail: { personId: person.id } } });
    return safePerson(person, userId);
  });
}

export async function renamePerson(userId, spaceId, personId, input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const revision = input?.revision;
  const gender = input?.gender;
  if (!name || name.length > 120 || !Number.isSafeInteger(revision) || revision < 0 ||
    (gender !== undefined && gender !== null && gender !== "male" && gender !== "female"))
    throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const membership = await assertSpaceAccess(tx, spaceId, userId);
    const person = await tx.person.findFirst({ where: { id: personId, spaceId } });
    if (!person || person.status === "MERGED") throw new FamilyAccessError("notFound", 404);
    if (!["OWNER", "ADMIN"].includes(membership.role) && person.linkedUserId !== userId && !(person.status === "DRAFT" && person.createdById === userId)) throw new FamilyAccessError("forbidden", 403);
    let details;
    try { details = parsePersonDetails(input, person); }
    catch { throw new FamilyAccessError("invalidInput"); }
    if (details.visibility === "RESTRICTED" && !["OWNER", "ADMIN"].includes(membership.role) && person.linkedUserId !== userId) throw new FamilyAccessError("forbidden", 403);
    const identityChanged = name !== person.name || details.birthYear !== person.birthYear ||
      details.deathYear !== person.deathYear || details.isDeceased !== person.isDeceased || details.visibility !== person.visibility;
    const becameRestricted = person.visibility !== "RESTRICTED" && details.visibility === "RESTRICTED";
    const changed = await tx.person.updateMany({ where: { id: personId, spaceId, revision }, data: {
      name, lang: /[\u0980-\u09ff]/.test(name) ? "bn" : "en", ...details,
      ...(gender === undefined ? {} : { gender }), revision: { increment: 1 },
    } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    const closed = await closePendingPersonReviews(tx, spaceId, personId, { claims: identityChanged, proposals: becameRestricted });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "personEdited", detail: { personId, ...closed } } });
    return safePerson(await tx.person.findUnique({ where: { id: personId }, select: PERSON_SELECT }), userId);
  }, { isolationLevel: "Serializable" });
}

export async function proposeRelationship(userId, spaceId, input) {
  const { from, to, type, replacesId = null, operation = "upsert" } = input || {};
  if (!TO_DB_TYPE[type] || !["upsert", "remove"].includes(operation) ||
    typeof from !== "string" || typeof to !== "string" || (replacesId !== null && typeof replacesId !== "string"))
    throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId);
    const endpoints = await tx.person.findMany({ where: { spaceId, id: { in: [from, to] }, OR: [
      { status: "PUBLISHED", visibility: "FAMILY" }, { status: "PUBLISHED", linkedUserId: userId },
    ] }, select: { id: true } });
    const actor = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId } }, select: { role: true } });
    if (endpoints.length !== 2 && !["OWNER", "ADMIN"].includes(actor.role)) throw new FamilyAccessError("notFound", 404);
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
    if (proposal.proposedById) {
      const author = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId: proposal.proposedById } }, select: { status: true } });
      if (author?.status !== "ACTIVE") throw new FamilyAccessError("conflict", 409);
    }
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
