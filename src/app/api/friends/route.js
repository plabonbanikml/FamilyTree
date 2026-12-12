import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const userSelect = {
      id: true,
      displayName: true,
      email: true,
      profile: { select: { verifiedTier: true, trustPoints: true } },
    };
    const [connections, users] = await Promise.all([
      db.friendConnection.findMany({
        where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
        include: {
          requester: { select: userSelect },
          addressee: { select: userSelect },
        },
        orderBy: { updatedAt: "desc" },
      }),
      db.user.findMany({
        where: { id: { not: userId } },
        select: userSelect,
        take: 40,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const friends = [];
    const incoming = [];
    const outgoing = [];
    const relatedIds = new Set([userId]);

    const formatUser = (u) => ({
      userId: u.id,
      name: u.displayName,
      email: u.email,
      avatar: null,
      badge: u.profile?.verifiedTier === "golden" ? "golden" : "blue",
      points: u.profile?.trustPoints ?? 70,
      initials: u.displayName.trim().split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase(),
    });

    for (const conn of connections) {
      const other = conn.requesterId === userId ? conn.addressee : conn.requester;
      relatedIds.add(other.id);
      const entry = {
        connectionId: conn.id,
        ...formatUser(other),
        status: conn.status,
      };
      if (conn.status === "ACCEPTED") friends.push(entry);
      else if (conn.status === "PENDING" && conn.addresseeId === userId) incoming.push(entry);
      else if (conn.status === "PENDING" && conn.requesterId === userId) outgoing.push(entry);
    }

    const suggestions = users.filter((u) => !relatedIds.has(u.id)).map(formatUser);

    return { currentUserId: userId, friends, incoming, outgoing, suggestions };
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const body = await readJson(request, 4_000);
    const action = String(body.action || "");

    if (action === "request") {
      const targetId = String(body.targetUserId || "");
      if (!targetId || targetId === userId) throw new HttpError("invalidInput", 400);
      const conn = await db.friendConnection.upsert({
        where: { requesterId_addresseeId: { requesterId: userId, addresseeId: targetId } },
        update: { status: "PENDING" },
        create: { requesterId: userId, addresseeId: targetId, status: "PENDING" },
      });
      return { ok: true, connectionId: conn.id, status: conn.status };
    } else if (action === "accept" || action === "decline") {
      const connectionId = String(body.connectionId || "");
      await db.friendConnection.updateMany({
        where: { id: connectionId, addresseeId: userId, status: "PENDING" },
        data: { status: action === "accept" ? "ACCEPTED" : "DECLINED" },
      });
    } else if (action === "cancel") {
      const connectionId = String(body.connectionId || "");
      await db.friendConnection.deleteMany({
        where: { id: connectionId, requesterId: userId, status: "PENDING" },
      });
    } else if (action === "remove") {
      const connectionId = String(body.connectionId || "");
      await db.friendConnection.deleteMany({
        where: { id: connectionId, OR: [{ requesterId: userId }, { addresseeId: userId }] },
      });
    } else {
      throw new HttpError("invalidInput", 400);
    }

    return { ok: true };
  });
}
