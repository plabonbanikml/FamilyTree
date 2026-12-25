import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { syncMemorialStage } from "@/features/memorial/server/protocol";
import { serializeEntry } from "@/features/memorial/server/serialize";
import { assertMemorialAudience } from "@/features/memorial/server/memorialPolicy";

export async function getPublishedMemorialView(viewerUserId, profileId, inviteToken = null) {
  const db = getPrisma();
  await syncMemorialStage(db, profileId);
  const profile = await db.memorialProfile.findUnique({
    where: { id: profileId },
    include: {
      entries: {
        where: { visibility: "MEMORIAL" },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        include: { media: true },
      },
      candles: true,
      tributes: {
        where: { hiddenAt: null },
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, displayName: true } } },
      },
    },
  });
  if (!profile || profile.stage !== "PUBLISHED" || !profile.publishMemorial) {
    throw new HttpError("notFound", 404);
  }
  await assertMemorialAudience(db, profile, viewerUserId, inviteToken);

  return {
    id: profile.id,
    displayName: profile.displayName,
    portraitUrl: profile.portraitUrl,
    epitaph: profile.epitaph || "",
    farewellHeadline: profile.farewellHeadline || "",
    publishedAt: profile.publishedAt?.toISOString() || null,
    allowAiCompanion: profile.allowAiCompanion,
    candleCount: profile.candles.length,
    myCandleLit: viewerUserId
      ? profile.candles.some((c) => c.userId === viewerUserId)
      : false,
    entries: profile.entries.map((entry) => {
      const serialized = serializeEntry(entry);
      if (inviteToken) {
        serialized.media = serialized.media.map((media) => ({
          ...media,
          url: `${media.url}?invite=${encodeURIComponent(inviteToken)}`,
        }));
      }
      return serialized;
    }),
    tributes: profile.tributes.map((t) => ({
      id: t.id,
      authorId: t.authorUserId,
      authorName: t.author?.displayName || "Family member",
      relationLabel: t.relationLabel || "",
      message: t.message,
      createdAt: t.createdAt.toISOString(),
    })),
  };
}

export async function toggleMemorialCandle(userId, profileId, inviteToken = null) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      ownerUserId: true,
      spaceId: true,
      stage: true,
      publishMemorial: true,
      audience: true,
      inviteToken: true,
    },
  });
  if (!profile || profile.stage !== "PUBLISHED" || !profile.publishMemorial) {
    throw new HttpError("notFound", 404);
  }
  await assertMemorialAudience(db, profile, userId, inviteToken);

  const existing = await db.memorialCandle.findUnique({
    where: { profileId_userId: { profileId, userId } },
  });
  let lit;
  if (existing) {
    await db.memorialCandle.delete({ where: { id: existing.id } });
    lit = false;
  } else {
    await db.memorialCandle.create({ data: { profileId, userId } });
    lit = true;
  }
  const candleCount = await db.memorialCandle.count({ where: { profileId } });
  return { lit, candleCount };
}

export async function createMemorialTribute(userId, profileId, input) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      ownerUserId: true,
      spaceId: true,
      stage: true,
      publishMemorial: true,
      audience: true,
      inviteToken: true,
    },
  });
  if (!profile || profile.stage !== "PUBLISHED" || !profile.publishMemorial) {
    throw new HttpError("notFound", 404);
  }
  await assertMemorialAudience(db, profile, userId, input.inviteToken || null);
  const message = String(input.message || "").trim();
  if (!message) throw new HttpError("invalidInput", 400);

  const tribute = await db.memorialTribute.create({
    data: {
      profileId,
      authorUserId: userId,
      relationLabel: input.relationLabel
        ? String(input.relationLabel).slice(0, 60)
        : null,
      message,
    },
    include: { author: { select: { id: true, displayName: true } } },
  });
  return {
    id: tribute.id,
    authorId: tribute.authorUserId,
    authorName: tribute.author?.displayName || "Family member",
    relationLabel: tribute.relationLabel || "",
    message: tribute.message,
    createdAt: tribute.createdAt.toISOString(),
  };
}

export async function deleteMemorialTribute(userId, profileId, tributeId) {
  const db = getPrisma();
  const tribute = await db.memorialTribute.findFirst({
    where: { id: tributeId, profileId },
    include: {
      profile: {
        include: {
          verifiers: { where: { userId, status: "ACTIVE" } },
          owner: { select: { id: true } },
        },
      },
    },
  });
  if (!tribute) throw new HttpError("notFound", 404);
  await assertMemorialAudience(
    db,
    tribute.profile,
    userId,
    null
  );

  const isAuthor = tribute.authorUserId === userId;
  const isVerifier = tribute.profile.verifiers.length > 0;
  const adminMembership = await db.membership.findUnique({
    where: { spaceId_userId: { spaceId: tribute.profile.spaceId, userId } },
    select: { role: true, status: true },
  });
  const isAdmin =
    adminMembership?.status === "ACTIVE" &&
    ["OWNER", "ADMIN"].includes(adminMembership.role);

  if (!isAuthor && !isVerifier && !isAdmin) {
    throw new HttpError("forbidden", 403);
  }
  await db.memorialTribute.delete({ where: { id: tribute.id } });
  return { deleted: true };
}
