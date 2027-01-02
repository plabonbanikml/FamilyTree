import "server-only";
import { randomBytes } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { assertSpaceAccess, FamilyAccessError } from "./spaces";
import { createFamilyNotifications, resolveFamilyNotifications } from "@/features/notifications/server";
import { closeMessagingAccess } from "@/features/messaging/memberLifecycle.server";
import { closeVaultMemberAccess } from "@/features/death-vault/server";
import { closeMemorialMemberAccess } from "@/features/memorial/server";

function maskEmail(email, normalizedQuery) {
  if (typeof email !== "string" || !email.includes("@")) return "";
  const lower = email.toLowerCase();
  if (normalizedQuery.includes("@") && lower === normalizedQuery) return email;
  const [local, domain] = email.split("@");
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function initialsFromName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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

export async function searchInviteCandidates(actorId, spaceId, rawQuery) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  const q = typeof rawQuery === "string" ? rawQuery.trim() : "";
  if (q.length < 2 || q.length > 120) return [];
  const normalizedQuery = q.toLowerCase();
  const users = await db.user.findMany({
    where: {
      id: { not: actorId },
      OR: [
        { email: { contains: q } },
        { displayName: { contains: q } },
      ],
    },
    select: {
      id: true,
      displayName: true,
      email: true,
      profile: {
        select: {
          visibleToFamily: true,
          location: true,
          occupation: true,
        },
      },
    },
    orderBy: { displayName: "asc" },
    take: 8,
  });
  if (!users.length) return [];
  const userIds = users.map((user) => user.id);
  const now = new Date();
  const [activeMemberships, openInvites, actorSpaces] = await Promise.all([
    db.membership.findMany({
      where: { spaceId, userId: { in: userIds }, status: "ACTIVE" },
      select: { userId: true },
    }),
    db.invitation.findMany({
      where: { spaceId, targetUserId: { in: userIds }, status: "OPEN", expiresAt: { gt: now } },
      select: { targetUserId: true },
    }),
    db.membership.findMany({
      where: { userId: actorId, status: "ACTIVE" },
      select: { spaceId: true },
    }),
  ]);
  const actorSpaceIds = actorSpaces.map((item) => item.spaceId);
  const sharedMemberships = actorSpaceIds.length
    ? await db.membership.findMany({
        where: { spaceId: { in: actorSpaceIds }, userId: { in: userIds }, status: "ACTIVE" },
        select: { userId: true },
      })
    : [];
  const activeSet = new Set(activeMemberships.map((item) => item.userId));
  const openInviteSet = new Set(openInvites.map((item) => item.targetUserId));
  const sharedSet = new Set(sharedMemberships.map((item) => item.userId));
  return users.map((user) => {
    const canShowProfileDetails = sharedSet.has(user.id) && Boolean(user.profile?.visibleToFamily);
    return {
      id: user.id,
      displayName: user.displayName,
      initials: initialsFromName(user.displayName),
      emailPreview: maskEmail(user.email, normalizedQuery),
      location: canShowProfileDetails ? user.profile?.location || null : null,
      occupation: canShowProfileDetails ? user.profile?.occupation || null : null,
      profilePrivate: !canShowProfileDetails,
      isActiveMember: activeSet.has(user.id),
      hasOpenInvite: openInviteSet.has(user.id),
    };
  });
}

export async function createInvitation(actorId, spaceId, input) {
  const rawUserId = typeof input?.targetUserId === "string" ? input.targetUserId.trim() : "";
  const rawEmail = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const validUserId = rawUserId.length > 0 && rawUserId.length <= 36;
  const validEmail = rawEmail.length > 0 && rawEmail.length <= 254 && rawEmail.includes("@");
  if (!validUserId && !validEmail) throw new FamilyAccessError("invalidInput");
  if (validUserId && rawUserId === actorId) throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const target = validUserId
      ? await tx.user.findUnique({ where: { id: rawUserId }, select: { id: true, displayName: true } })
      : await tx.user.findUnique({ where: { email: rawEmail }, select: { id: true, displayName: true } });
    if (!target) throw new FamilyAccessError("notFound", 404);
    if (target.id === actorId) throw new FamilyAccessError("invalidInput");
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId: target.id } } });
    if (membership && ["PENDING", "APPROVED", "ACTIVE"].includes(membership.status)) {
      throw new FamilyAccessError("duplicateRequest", 409);
    }
    const now = new Date();
    const existingInvite = await tx.invitation.findFirst({
      where: { spaceId, targetUserId: target.id, status: "OPEN", expiresAt: { gt: now } },
      select: { id: true },
    });
    if (existingInvite) throw new FamilyAccessError("duplicateRequest", 409);
    const invitation = await tx.invitation.create({
      data: {
        spaceId,
        targetUserId: target.id,
        sentById: actorId,
        codeHash: randomBytes(32).toString("hex"),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      select: { id: true, expiresAt: true },
    });
    await tx.auditEvent.create({
      data: { spaceId, actorId, action: "invitationCreated", detail: { invitationId: invitation.id, targetUserId: target.id } },
    });
    await createFamilyNotifications(tx, {
      recipientIds: [target.id],
      spaceId,
      kind: "FAMILY_INVITATION",
      subjectId: invitation.id,
      actionRequired: true,
      expiresAt: invitation.expiresAt,
    });
    return {
      id: invitation.id,
      targetUserId: target.id,
      targetDisplayName: target.displayName,
      status: "OPEN",
      expiresAt: invitation.expiresAt,
    };
  }, { isolationLevel: "Serializable" });
}

export async function listInvitations(actorId, spaceId) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, actorId, ["OWNER", "ADMIN"]);
  const now = new Date();
  const select = {
    id: true,
    targetUserId: true,
    status: true,
    expiresAt: true,
    usedAt: true,
    createdAt: true,
    targetUser: { select: { displayName: true } },
  };
  const [open, recent] = await Promise.all([
    db.invitation.findMany({ where: { spaceId, status: "OPEN", expiresAt: { gt: now } }, select, orderBy: { createdAt: "desc" } }),
    db.invitation.findMany({
      where: { spaceId, OR: [{ status: { not: "OPEN" } }, { expiresAt: { lte: now } }] },
      select,
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  return [...open, ...recent]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((invitation) => {
      let status = invitation.status;
      if (status === "OPEN" && invitation.expiresAt <= now) status = "EXPIRED";
      else if (status === "USED") status = "ACCEPTED";
      else if (status === "REVOKED" && invitation.usedAt != null) status = "DECLINED";
      return {
        id: invitation.id,
        targetUserId: invitation.targetUserId,
        targetUser: invitation.targetUser,
        status,
        expiresAt: invitation.expiresAt,
        createdAt: invitation.createdAt,
      };
    });
}

export async function listMyOpenInvitations(userId) {
  return getPrisma().invitation.findMany({
    where: {
      targetUserId: userId,
      status: "OPEN",
      expiresAt: { gt: new Date() },
      space: { memberships: { none: { userId, status: "ACTIVE" } } },
    },
    select: {
      id: true,
      expiresAt: true,
      createdAt: true,
      space: { select: { id: true, name: true, lang: true } },
      sentBy: { select: { id: true, displayName: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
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

export async function respondToInvitation(userId, invitationId, decision) {
  if (typeof invitationId !== "string" || !invitationId || invitationId.length > 36 || !["ACCEPT", "DECLINE"].includes(decision)) {
    throw new FamilyAccessError("invalidInput");
  }
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const invitation = await tx.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation || invitation.targetUserId !== userId) throw new FamilyAccessError("notFound", 404);
    const now = new Date();
    if (invitation.status !== "OPEN" || invitation.expiresAt <= now) {
      throw new FamilyAccessError("invalidTransition", 409);
    }
    if (decision === "ACCEPT") {
      const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId: invitation.spaceId, userId } } });
      if (membership?.status === "ACTIVE") throw new FamilyAccessError("duplicateRequest", 409);
      const used = await tx.invitation.updateMany({
        where: { id: invitation.id, status: "OPEN", expiresAt: { gt: now } },
        data: { status: "USED", usedAt: now },
      });
      if (used.count !== 1) throw new FamilyAccessError("invalidTransition", 409);
      await revokeUnusedInvitations(tx, invitation.spaceId, userId, now);
      // Membership and Family Relationship stay strictly separate: never create or link a Person node here.
      await tx.membership.upsert({
        where: { spaceId_userId: { spaceId: invitation.spaceId, userId } },
        create: { spaceId: invitation.spaceId, userId, role: "MEMBER", status: "ACTIVE" },
        update: { role: "MEMBER", status: "ACTIVE" },
      });
      await resolveFamilyNotifications(tx, { spaceId: invitation.spaceId, kind: "FAMILY_INVITATION", subjectId: invitation.id });
      await tx.notification.updateMany({
        where: { spaceId: invitation.spaceId, recipientId: userId, kind: "FAMILY_INVITATION", subjectId: invitation.id, readAt: null },
        data: { readAt: now },
      });
      if (invitation.sentById && invitation.sentById !== userId) {
        await createFamilyNotifications(tx, {
          recipientIds: [invitation.sentById],
          spaceId: invitation.spaceId,
          kind: "INVITATION_ACCEPTED",
          subjectId: invitation.id,
        });
      }
      await tx.auditEvent.create({
        data: { spaceId: invitation.spaceId, actorId: userId, action: "invitationAccepted", detail: { invitationId: invitation.id } },
      });
      return { invitationId: invitation.id, spaceId: invitation.spaceId, status: "ACTIVE" };
    }

    const declined = await tx.invitation.updateMany({
      where: { id: invitation.id, status: "OPEN", expiresAt: { gt: now } },
      data: { status: "REVOKED", usedAt: now },
    });
    if (declined.count !== 1) throw new FamilyAccessError("invalidTransition", 409);
    await resolveFamilyNotifications(tx, { spaceId: invitation.spaceId, kind: "FAMILY_INVITATION", subjectId: invitation.id });
    await tx.notification.updateMany({
      where: { spaceId: invitation.spaceId, recipientId: userId, kind: "FAMILY_INVITATION", subjectId: invitation.id, readAt: null },
      data: { readAt: now },
    });
    if (invitation.sentById && invitation.sentById !== userId) {
      await createFamilyNotifications(tx, {
        recipientIds: [invitation.sentById],
        spaceId: invitation.spaceId,
        kind: "INVITATION_DECLINED",
        subjectId: invitation.id,
      });
    }
    await tx.auditEvent.create({
      data: { spaceId: invitation.spaceId, actorId: userId, action: "invitationDeclined", detail: { invitationId: invitation.id } },
    });
    return { invitationId: invitation.id, spaceId: invitation.spaceId, status: "DECLINED" };
  }, { isolationLevel: "Serializable" });
}

export async function reviewMembership(actorId, spaceId, userId, decision) {
  if (decision !== "REVOKED") throw new FamilyAccessError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const actor = await assertSpaceAccess(tx, spaceId, actorId, ["OWNER", "ADMIN"]);
    const membership = await tx.membership.findUnique({ where: { spaceId_userId: { spaceId, userId } } });
    if (!membership || membership.role === "OWNER" || membership.status !== "ACTIVE") {
      throw new FamilyAccessError("invalidTransition", 409);
    }
    if (membership.role === "ADMIN" && actor.role !== "OWNER") throw new FamilyAccessError("forbidden", 403);
    const changed = await tx.membership.updateMany({ where: { id: membership.id, status: membership.status }, data: { status: decision } });
    if (changed.count !== 1) throw new FamilyAccessError("conflict", 409);
    await closeDepartingMemberWork(tx, spaceId, userId);
    await createFamilyNotifications(tx, { recipientIds: [userId], spaceId, kind: "MEMBERSHIP_REVOKED", subjectId: membership.id });
    await tx.auditEvent.create({ data: { spaceId, actorId, action: "membershipReviewed", detail: { userId, decision } } });
    return { userId, status: decision };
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
