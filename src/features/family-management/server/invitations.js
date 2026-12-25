import "server-only";
import { createHmac, randomInt } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "./spaces";
import { consumeJoinAttempt } from "./joinAttempts";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";
import { closeMessagingAccess } from "@/features/messaging/memberLifecycle.server";
import { closeVaultMemberAccess } from "@/features/death-vault/server";
import { closeMemorialMemberAccess } from "@/features/memorial/server";

function codeHash(code) {
  if (!process.env.INVITATION_CODE_SECRET || process.env.INVITATION_CODE_SECRET.length < 32) {
    throw new Error("INVITATION_CODE_SECRET must be at least 32 characters");
  }
  return createHmac("sha256", process.env.INVITATION_CODE_SECRET).update(code).digest("hex");
}

function makeCode() {
  return Array.from({ length: 16 }, () => randomInt(0, 10)).join("");
}

async function revokeUnusedInvitations(tx, spaceId, userId, now = new Date()) {
  const open = await tx.invitation.findMany({ where: { spaceId, targetUserId: userId, status: "OPEN" }, select: { id: true } });
  if (!open.length) return;
  const ids = open.map((item) => item.id);
  await tx.invitation.updateMany({ where: { spaceId, targetUserId: userId, status: "OPEN" }, data: { status: "REVOKED" } });
  await tx.notification.updateMany({ where: { spaceId, kind: "FAMILY_INVITATION", subjectId: { in: ids }, resolvedAt: null }, data: { resolvedAt: now } });
}

// A departing account must not leave actionable tree requests or retain a person link.
async function closeDepartingMemberWork(tx, spaceId, userId) {
  const now = new Date();
  const [claims, proposals] = await Promise.all([
    tx.personClaim.findMany({ where: { spaceId, userId, status: "PENDING" }, select: { id: true } }),
    tx.relationshipProposal.findMany({ where: { spaceId, proposedById: userId, status: "PENDING" }, select: { id: true } }),
  ]);
  await tx.personClaim.updateMany({ where: { spaceId, userId, status: "PENDING" }, data: { status: "DECLINED", reviewedAt: now } });
  await tx.relationshipProposal.updateMany({ where: { spaceId, proposedById: userId, status: "PENDING" }, data: { status: "DECLINED", reviewedAt: now } });
  await revokeUnusedInvitations(tx, spaceId, userId, now);
  await closeMessagingAccess(tx, spaceId, userId);
  await closeVaultMemberAccess(tx, spaceId, userId);
  await closeMemorialMemberAccess(tx, spaceId, userId);
  await tx.person.updateMany({ where: { spaceId, linkedUserId: userId }, data: { linkedUserId: null, revision: { increment: 1 } } });
  await tx.notification.updateMany({ where: { spaceId, resolvedAt: null, OR: [
    { recipientId: userId, actionRequired: true },
    { kind: "CLAIM_REQUEST", subjectId: { in: claims.map((item) => item.id) } },
    { kind: "RELATIONSHIP_PROPOSAL", subjectId: { in: proposals.map((item) => item.id) } },
  ] }, data: { resolvedAt: now } });
}

export async function createInvitation(actorId, spaceId, input) {
  const targetUserId = input?.targetUserId;
  if (typeof targetUserId !== "string" || targetUserId.length > 36 || targetUserId === actorId) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const target = await tx.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
    if (!target) throw new FamilyAccessError("notFound", 404);
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId: targetUserId } } });
    if (membership && ["PENDING", "APPROVED", "ACTIVE"].includes(membership.status)) throw new FamilyAccessError("duplicateRequest", 409);
    const existingInvite = await tx.invitation.findFirst({ where: { spaceId, targetUserId, status: "OPEN", expiresAt: { gt: new Date() } }, select: { id: true } });
    if (existingInvite) throw new FamilyAccessError("duplicateRequest", 409);
    const code = makeCode();
    const invitation = await tx.invitation.create({ data: {
      spaceId, targetUserId, sentById: actorId, codeHash: codeHash(code),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    }, select: { id: true, expiresAt: true } });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "invitationCreated", detail: { invitationId: invitation.id, targetUserId } } });
    await createFamilyNotifications(tx, { recipientIds: [targetUserId], spaceId, kind: "FAMILY_INVITATION",
      subjectId: invitation.id, actionRequired: true, expiresAt: invitation.expiresAt });
    return { ...invitation, code };
  }, { isolationLevel: "Serializable" });
}

export async function listInvitations(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  const now = new Date();
  const select = { id: true, targetUserId: true, status: true, expiresAt: true, createdAt: true,
    targetUser: { select: { displayName: true } } };
  const [open, recent] = await Promise.all([
    db.invitation.findMany({ where: { spaceId, status: "OPEN", expiresAt: { gt: now } }, select, orderBy: { createdAt: "desc" } }),
    db.invitation.findMany({ where: { spaceId, OR: [{ status: { not: "OPEN" } }, { expiresAt: { lte: now } }] },
      select, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return [...open, ...recent].sort((a, b) => b.createdAt - a.createdAt).map((invitation) => ({ ...invitation,
    status: invitation.status === "OPEN" && invitation.expiresAt <= now ? "EXPIRED" : invitation.status }));
}

export async function listMyOpenInvitations(userId) {
  return getPrisma().invitation.findMany({
    where: { targetUserId: userId, status: "OPEN", expiresAt: { gt: new Date() },
      space: { memberships: { none: { userId, status: { in: ["PENDING", "APPROVED", "ACTIVE"] } } } } },
    select: { id: true, expiresAt: true, space: { select: { name: true, lang: true } } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
}

export async function revokeInvitation(actorId, spaceId, invitationId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const changed = await tx.invitation.updateMany({ where: { id: invitationId, spaceId, status: "OPEN" },
      data: { status: "REVOKED" } });
    if (changed.count !== 1) throw new FamilyAccessError("invalidTransition", 409);
    const invitation = await tx.invitation.findUnique({ where: { id: invitationId }, select: { targetUserId: true } });
    await resolveFamilyNotifications(tx, { spaceId, kind: "FAMILY_INVITATION", subjectId: invitationId });
    await createFamilyNotifications(tx, { recipientIds: [invitation.targetUserId], spaceId, kind: "INVITATION_REVOKED", subjectId: invitationId });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "invitationRevoked", detail: { invitationId } } });
    return { invitationId, status: "REVOKED" };
  });
}

export async function requestMembership(userId, input) {
  await consumeJoinAttempt(userId);
  const code = typeof input?.code === "string" ? input.code.replace(/[\u09e6-\u09ef]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6)).replace(/[\s-]/g, "") : "";
  if (!/^\d{16}$/.test(code)) throw new FamilyAccessError("invalidCode");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const invitation = await tx.invitation.findUnique({ where: { codeHash: codeHash(code) } });
    if (!invitation || invitation.targetUserId !== userId || invitation.status !== "OPEN" || invitation.expiresAt <= new Date()) throw new FamilyAccessError("invalidCode");
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId: invitation.spaceId, userId } } });
    if (membership && ["PENDING", "APPROVED", "ACTIVE"].includes(membership.status)) throw new FamilyAccessError("duplicateRequest", 409);
    const used = await tx.invitation.updateMany({ where: { id: invitation.id, status: "OPEN", expiresAt: { gt: new Date() } }, data: { status: "USED", usedAt: new Date() } });
    if (used.count !== 1) throw new FamilyAccessError("invalidCode");
    await revokeUnusedInvitations(tx, invitation.spaceId, userId);
    const requested = await tx.membership.upsert({ where: { spaceId_userId: { spaceId: invitation.spaceId, userId } },
      create: { spaceId: invitation.spaceId, userId, status: "PENDING" },
      update: { status: "PENDING", role: "MEMBER" } });
    await resolveFamilyNotifications(tx, { spaceId: invitation.spaceId, kind: "FAMILY_INVITATION", subjectId: invitation.id });
    const reviewers = await tx.membership.findMany({ where: { spaceId: invitation.spaceId, status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] } }, select: { userId: true } });
    await createFamilyNotifications(tx, { recipientIds: reviewers.map((item) => item.userId).filter((id) => id !== userId),
      spaceId: invitation.spaceId, kind: "JOIN_REQUEST", subjectId: requested.id, actionRequired: true });
    await tx.auditEvent.create({ data: { spaceId: invitation.spaceId, actorId: userId, action: "membershipRequested" } });
    return { spaceId: invitation.spaceId, status: "PENDING" };
  }, { isolationLevel: "Serializable" });
}

export async function reviewMembership(actorId, spaceId, userId, decision) {
  if (!["APPROVED", "DECLINED", "REVOKED"].includes(decision)) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const actor = await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId } } });
    if (!membership || membership.role === "OWNER" ||
      (decision === "REVOKED" ? membership.status !== "ACTIVE" : membership.status !== "PENDING")) throw new FamilyAccessError("invalidTransition", 409);
    if (membership.role === "ADMIN" && actor.role !== "OWNER") throw new FamilyAccessError("forbidden", 403);
    const changed = await tx.membership.updateMany({ where: { id: membership.id, status: membership.status }, data: { status: decision } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    if (decision === "REVOKED" || decision === "DECLINED") await closeDepartingMemberWork(tx, spaceId, userId);
    if (decision !== "REVOKED") await resolveFamilyNotifications(tx, { spaceId, kind: "JOIN_REQUEST", subjectId: membership.id });
    await createFamilyNotifications(tx, { recipientIds: [userId], spaceId,
      kind: decision === "APPROVED" ? "JOIN_APPROVED" : decision === "DECLINED" ? "JOIN_DECLINED" : "MEMBERSHIP_REVOKED",
      subjectId: membership.id, actionRequired: decision === "APPROVED" });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "membershipReviewed", detail: { userId, decision } } });
    return { userId, status: decision };
  });
}

export async function activateMembership(userId, spaceId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const changed = await tx.membership.updateMany({ where: { spaceId, userId, status: "APPROVED" }, data: { status: "ACTIVE" } });
    if (changed.count !== 1) throw new FamilyAccessError("invalidTransition", 409);
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId } }, select: { id: true } });
    await revokeUnusedInvitations(tx, spaceId, userId);
    await resolveFamilyNotifications(tx, { spaceId, kind: "JOIN_APPROVED", subjectId: membership.id });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "membershipActivated" } });
    return { spaceId, status: "ACTIVE" };
  });
}

export async function leaveFamilySpace(userId, spaceId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const membership = await assertSpaceAccess(tx, spaceId, userId);
    if (membership.role === "OWNER") throw new FamilyAccessError("invalidTransition", 409);
    const changed = await tx.membership.updateMany({ where: { id: membership.id, status: "ACTIVE" }, data: { status: "LEFT" } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await closeDepartingMemberWork(tx, spaceId, userId);
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "membershipLeft" } });
    return { spaceId, status: "LEFT" };
  });
}
