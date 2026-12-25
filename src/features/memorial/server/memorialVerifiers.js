import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { assertMutableProfile } from "@/features/memorial/server/memorialPolicy";

export async function replaceMemorialVerifiers(userId, verifierIds = []) {
  const db = getPrisma();
  const cleanIds = Array.from(new Set(verifierIds.filter((id) => id && id !== userId)));
  return db.$transaction(async (tx) => {
    const profile = await tx.memorialProfile.findUnique({
      where: { ownerUserId: userId },
    });
    if (!profile) throw new HttpError("notFound", 404);
    assertMutableProfile(profile);

    if (cleanIds.length > 0) {
      const memberships = await tx.membership.findMany({
        where: {
          spaceId: profile.spaceId,
          status: "ACTIVE",
          userId: { in: cleanIds },
        },
        select: { userId: true },
      });
      if (memberships.length !== cleanIds.length) {
        throw new HttpError("invalidSpaceMember", 400);
      }
    }

    await tx.memorialVerifier.deleteMany({
      where: { profileId: profile.id, userId: { notIn: cleanIds } },
    });
    for (const uid of cleanIds) {
      await tx.memorialVerifier.upsert({
        where: { profileId_userId: { profileId: profile.id, userId: uid } },
        create: { profileId: profile.id, userId: uid, status: "ACTIVE" },
        update: { status: "ACTIVE" },
      });
    }
    return { ok: true, verifierIds: cleanIds };
  });
}
