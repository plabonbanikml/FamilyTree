import "server-only";
import { getPrisma } from "@/lib/prisma";
import { toIsoDate } from "@/lib/dateUtils";
import { HttpError } from "@/lib/httpError";

const DEFAULT_ALERTS = { familyInvitationAlerts: true, familyReviewAlerts: true, revision: 0 };

export async function getAccountSettings(userId) {
  const db = getPrisma();
  const [settings, ownedSpaces] = await Promise.all([
    db.userSettings.findUnique({ where: { userId }, select: { familyInvitationAlerts: true, familyReviewAlerts: true, revision: true } }),
    db.familySpace.findMany({ where: { ownerId: userId }, select: { id: true, name: true, lang: true }, orderBy: { createdAt: "asc" } }),
  ]);
  return { ...(settings || DEFAULT_ALERTS), ownedSpaces };
}

export async function updateAccountSettings(userId, input) {
  if (typeof input?.familyInvitationAlerts !== "boolean" || typeof input?.familyReviewAlerts !== "boolean" ||
    !Number.isSafeInteger(input?.revision) || input.revision < 0) throw new HttpError("invalidInput");
  const db = getPrisma();
  await db.$transaction(async (tx) => {
    await tx.userSettings.upsert({ where: { userId }, create: { userId }, update: {} });
    const changed = await tx.userSettings.updateMany({ where: { userId, revision: input.revision }, data: {
      familyInvitationAlerts: input.familyInvitationAlerts,
      familyReviewAlerts: input.familyReviewAlerts,
      revision: { increment: 1 },
    } });
    if (changed.count !== 1) throw new HttpError("conflict", 409);
  });
  return getAccountSettings(userId);
}

export async function exportAccountData(userId) {
  const user = await getPrisma().user.findUnique({ where: { id: userId }, select: {
    id: true, email: true, displayName: true, dateOfBirth: true, emailVerified: true, createdAt: true,
    profile: { select: { bio: true, location: true, occupation: true, education: true, phone: true,
      visibleToFamily: true, showBirthday: true, showContact: true } },
    settings: { select: { familyInvitationAlerts: true, familyReviewAlerts: true } },
    profileImages: { select: { kind: true, contentType: true, data: true, updatedAt: true } },
    memberships: { select: { status: true, role: true, createdAt: true,
      space: { select: { id: true, name: true, lang: true } } } },
    linkedPersons: { select: { id: true, name: true, lang: true, status: true, birthYear: true, deathYear: true, biography: true, visibility: true,
      space: { select: { id: true, name: true, lang: true } } } },
    claims: { select: { id: true, personId: true, status: true, createdAt: true } },
    notifications: { select: { id: true, kind: true, subjectId: true, readAt: true, resolvedAt: true,
      createdAt: true, space: { select: { id: true, name: true, lang: true } } } },
    sentChatMessages: { select: { id: true, threadId: true, body: true, createdAt: true, editedAt: true, deletedAt: true },
      orderBy: { createdAt: "asc" } },
  } });
  if (!user) throw new HttpError("notFound", 404);
  return {
    version: 1, exportedAt: new Date().toISOString(),
    scope: "account-owned-data",
    account: { id: user.id, email: user.email, displayName: user.displayName,
      dateOfBirth: toIsoDate(user.dateOfBirth),
      emailVerified: user.emailVerified, createdAt: user.createdAt },
    profile: user.profile,
    settings: user.settings || { familyInvitationAlerts: true, familyReviewAlerts: true },
    images: user.profileImages.map((image) => ({ kind: image.kind, contentType: image.contentType,
      dataBase64: Buffer.from(image.data).toString("base64"), updatedAt: image.updatedAt })),
    memberships: user.memberships,
    linkedPeople: user.linkedPersons,
    claims: user.claims,
    notifications: user.notifications,
    sentMessages: user.sentChatMessages,
  };
}
