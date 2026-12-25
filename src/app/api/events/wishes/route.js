import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { wishes: [] };

    const wishes = await db.celebrationWish.findMany({
      where: { spaceId: { in: spaceIds } },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { fromUser: { select: { id: true, displayName: true } } },
    });

    return {
      wishes: wishes.map((w) => ({
        id: w.id,
        targetPersonId: w.targetPersonId,
        targetName: w.targetName,
        kind: w.kind,
        message: w.message,
        fromName: w.fromUser?.displayName || "Family member",
        createdAt: w.createdAt.toISOString(),
      })),
    };
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);

    const body = await readJson(request, 6_000);
    const targetName = String(body.targetName || body.recipientName || "").trim();
    const message = String(body.message || "").trim();
    if (!targetName || !message) throw new HttpError("invalidInput", 400);

    const created = await db.celebrationWish.create({
      data: {
        spaceId: spaceIds[0],
        fromUserId: userId,
        targetPersonId: body.targetPersonId
          ? String(body.targetPersonId).slice(0, 36)
          : null,
        targetName: targetName.slice(0, 120),
        kind: String(body.kind || "birthday").slice(0, 24),
        message,
      },
      include: { fromUser: { select: { id: true, displayName: true } } },
    });

    return {
      wishId: created.id,
      wish: {
        id: created.id,
        targetPersonId: created.targetPersonId,
        targetName: created.targetName,
        kind: created.kind,
        message: created.message,
        fromName: created.fromUser?.displayName || "Family member",
        createdAt: created.createdAt.toISOString(),
      },
    };
  });
}
