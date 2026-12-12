import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { rooms: [] };

    const rooms = await db.chatThread.findMany({
      where: { spaceId: { in: spaceIds }, kind: "ROOM" },
      orderBy: { updatedAt: "desc" },
      include: {
        participants: {
          where: { active: true },
          include: { user: { select: { id: true, displayName: true } } },
        },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return {
      rooms: rooms.map((r) => ({
        id: r.id,
        spaceId: r.spaceId,
        title: r.title || "Family Live Room",
        roomMode: r.roomMode || "voice",
        roomMediaUrl: r.roomMediaUrl || null,
        activeParticipants: r.participants.map((p) => ({
          userId: p.userId,
          name: p.user?.displayName || "Family member",
        })),
        lastMessageAt: r.lastMessageAt?.toISOString() || r.createdAt.toISOString(),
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
    const title = String(body.title || "").trim();
    if (!title || title.length > 80) throw new HttpError("invalidInput", 400);

    const spaceId = body.spaceId && spaceIds.includes(body.spaceId) ? body.spaceId : spaceIds[0];
    const spaceMembers = await db.membership.findMany({
      where: { spaceId, status: "ACTIVE" },
      select: { userId: true },
    });

    const roomMode = body.roomMode === "cinema" ? "cinema" : "voice";
    const roomMediaUrl = body.roomMediaUrl ? String(body.roomMediaUrl).trim().slice(0, 500) : null;

    const created = await db.chatThread.create({
      data: {
        spaceId,
        kind: "ROOM",
        title,
        roomMode,
        roomMediaUrl,
        createdById: userId,
        lastMessageAt: new Date(),
        participants: {
          create: spaceMembers.map((m) => ({ userId: m.userId, active: true })),
        },
      },
    });

    return { room: { id: created.id, title: created.title, roomMode: created.roomMode, spaceId: created.spaceId } };
  });
}
