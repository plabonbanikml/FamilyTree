import "server-only";
import { randomBytes } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";
import { syncMemorialStage } from "@/features/memorial/server/protocol";
import { removeMemorialMedia, queueMemorialMediaFiles } from "@/features/memorial/server/media";
import { serializeProfile } from "@/features/memorial/server/serialize";
import { isActiveSpaceMember, assertMutableProfile } from "@/features/memorial/server/memorialPolicy";

const AVATAR_USER_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: { select: { visibleToFamily: true } },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

function generateInviteToken() {
  return `mem-${randomBytes(12).toString("hex")}`;
}

export async function getOwnerMemorial(userId) {
  const db = getPrisma();
  const meta = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  if (!meta) return { memorialCreated: false, memorial: null };

  await syncMemorialStage(db, meta.id);

  const profile = await db.memorialProfile.findUnique({
    where: { id: meta.id },
    include: {
      owner: { select: AVATAR_USER_SELECT },
      space: { select: { id: true, name: true } },
      entries: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        include: { media: true },
      },
      verifiers: { include: { user: { select: { id: true, displayName: true } } } },
      passingReport: { include: { votes: true } },
      auditEvents: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { id: true, displayName: true } } },
      },
      candles: true,
      tributes: {
        where: { hiddenAt: null },
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, displayName: true } } },
      },
    },
  });
  if (!profile) return { memorialCreated: false, memorial: null };
  return {
    memorialCreated: true,
    memorial: serializeProfile(profile, resolveVisibleUserAvatar(profile.owner, userId)),
  };
}

export async function createOwnerMemorial(userId, input) {
  const db = getPrisma();
  const existing = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  if (existing) throw new HttpError("memorialAlreadyExists", 409);

  const spaceId = String(input.spaceId || "").trim();
  const displayName = String(input.displayName || "").trim().slice(0, 120);
  if (!spaceId || !displayName) throw new HttpError("invalidInput", 400);
  if (!(await isActiveSpaceMember(db, spaceId, userId))) {
    throw new HttpError("forbidden", 403);
  }

  const profile = await db.memorialProfile.create({
    data: {
      ownerUserId: userId,
      spaceId,
      displayName,
      portraitUrl: input.portraitUrl ? String(input.portraitUrl) : null,
      epitaph: input.epitaph ? String(input.epitaph).slice(0, 240) : null,
      farewellHeadline: input.farewellHeadline
        ? String(input.farewellHeadline).slice(0, 200)
        : null,
      coolingDays: [7, 14, 30].includes(Number(input.coolingDays))
        ? Number(input.coolingDays)
        : 7,
      // M2: Strict Opt-In defaults
      publishMemorial: false,
      autoPostToFamily: false,
      allowAiCompanion: false,
      audience: "FAMILY",
      stage: "ACTIVE",
      passingReport: { create: { status: "ACTIVE" } },
      auditEvents: {
        create: { actorUserId: userId, actionKey: "audit.archiveCreated" },
      },
    },
    include: {
      owner: { select: AVATAR_USER_SELECT },
      space: { select: { id: true, name: true } },
      entries: { include: { media: true } },
      verifiers: { include: { user: { select: { id: true, displayName: true } } } },
      passingReport: { include: { votes: true } },
      auditEvents: { include: { actor: { select: { id: true, displayName: true } } } },
    },
  });
  return {
    memorial: serializeProfile(profile, resolveVisibleUserAvatar(profile.owner, userId)),
  };
}

export async function updateOwnerMemorial(userId, input) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
    include: { passingReport: true },
  });
  if (!profile) throw new HttpError("notFound", 404);
  if (
    ["VERIFYING", "COOLING", "PUBLISHED"].includes(profile.stage) &&
    input.publishMemorial !== false
  ) {
    assertMutableProfile(profile);
  }

  const data = { revision: { increment: 1 } };
  if (typeof input.displayName === "string" && input.displayName.trim()) {
    data.displayName = input.displayName.trim().slice(0, 120);
  }
  if (input.portraitUrl !== undefined) {
    data.portraitUrl = input.portraitUrl ? String(input.portraitUrl) : null;
  }
  if (input.epitaph !== undefined) {
    data.epitaph = input.epitaph ? String(input.epitaph).slice(0, 240) : null;
  }
  if (input.farewellHeadline !== undefined) {
    data.farewellHeadline = input.farewellHeadline
      ? String(input.farewellHeadline).slice(0, 200)
      : null;
  }
  if (input.publishMemorial !== undefined) {
    data.publishMemorial = Boolean(input.publishMemorial);
  }
  if (input.autoPostToFamily !== undefined) {
    data.autoPostToFamily = Boolean(input.autoPostToFamily);
  }
  if (input.allowAiCompanion !== undefined) {
    data.allowAiCompanion = Boolean(input.allowAiCompanion);
  }
  if (["FAMILY", "INVITE", "PUBLIC"].includes(String(input.audience || "").toUpperCase())) {
    const audience = String(input.audience).toUpperCase();
    data.audience = audience;
    if (audience === "INVITE" && !profile.inviteToken) {
      data.inviteToken = generateInviteToken();
    }
  }
  if (input.rotateInviteToken) {
    data.inviteToken = generateInviteToken();
  }
  if ([7, 14, 30].includes(Number(input.coolingDays))) {
    data.coolingDays = Number(input.coolingDays);
  }

  if (typeof input.spaceId === "string" && input.spaceId && input.spaceId !== profile.spaceId) {
    if (profile.stage !== "ACTIVE") throw new HttpError("invalidTransition", 409);
    if (!(await isActiveSpaceMember(db, input.spaceId, userId))) {
      throw new HttpError("forbidden", 403);
    }
    data.spaceId = input.spaceId;
    await db.$transaction([
      db.memorialVerifier.deleteMany({ where: { profileId: profile.id } }),
      db.memorialProfile.update({ where: { id: profile.id }, data }),
    ]);
    return { ok: true, spaceSwitched: true };
  }

  if (
    input.publishMemorial === false &&
    ["VERIFYING", "COOLING", "PUBLISHED"].includes(profile.stage)
  ) {
    data.stage = "ACTIVE";
    data.publishedAt = null;
    await db.$transaction(async (tx) => {
      if (profile.passingReport) {
        await tx.memorialVerificationVote.deleteMany({
          where: { reportId: profile.passingReport.id },
        });
        await tx.memorialPassingReport.update({
          where: { id: profile.passingReport.id },
          data: {
            status: "ACTIVE",
            reporterUserId: null,
            evidenceName: null,
            evidenceStorageKey: null,
            reportedAt: null,
            expiresAt: null,
            coolingStartsAt: null,
            coolingEndsAt: null,
            disputedAt: null,
            disputeReason: null,
            revision: { increment: 1 },
          },
        });
      }
      await tx.memorialProfile.update({ where: { id: profile.id }, data });
      await tx.memorialAuditEvent.create({
        data: {
          profileId: profile.id,
          actorUserId: userId,
          actionKey: "audit.publishConsentRevoked",
        },
      });
    });
  } else {
    await db.memorialProfile.update({ where: { id: profile.id }, data });
  }
  await db.memorialAuditEvent.create({
    data: {
      profileId: profile.id,
      actorUserId: userId,
      actionKey: "audit.consentSaved",
    },
  });
  return { ok: true };
}

export async function deleteOwnerMemorial(userId) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
    select: { id: true, stage: true },
  });
  if (!profile) throw new HttpError("notFound", 404);
  if (profile.stage !== "ACTIVE") {
    throw new HttpError("deleteOnlyActive", 409);
  }
  const media = await db.memorialMedia.findMany({
    where: { entry: { profileId: profile.id } },
    select: { storageKey: true },
  });
  await queueMemorialMediaFiles(media.map((item) => item.storageKey));
  await db.memorialProfile.delete({ where: { id: profile.id } });
  await Promise.all(media.map((item) => removeMemorialMedia(item.storageKey)));
  return { deleted: true };
}
