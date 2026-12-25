import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const userSelect = {
      id: true,
      displayName: true,
      profile: { select: { trustPoints: true, verifiedTier: true } },
    };
    const spaceIds = await getActiveSpaceIds(db, userId);
    const [connections, spaceMembers] = await Promise.all([
      db.friendConnection.findMany({
        where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
        include: {
          requester: { select: userSelect },
          addressee: { select: userSelect },
        },
        orderBy: { updatedAt: "desc" },
      }),
      spaceIds.length
        ? db.membership.findMany({
            where: {
              spaceId: { in: spaceIds },
              status: "ACTIVE",
              userId: { not: userId },
            },
            select: { user: { select: userSelect } },
            take: 40,
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
    ]);
    const seenCandidateIds = new Set();
    const users = [];
    for (const row of spaceMembers) {
      if (row.user && !seenCandidateIds.has(row.user.id)) {
        seenCandidateIds.add(row.user.id);
        users.push(row.user);
      }
    }

    const friends = [];
    const incoming = [];
    const outgoing = [];
    const relatedIds = new Set([userId]);

    const formatUser = (u) => ({
      userId: u.id,
      name: u.displayName,
      avatar: null,
      verificationStatus: u.profile?.verifiedTier || "none",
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
      const target = await db.user.findUnique({
        where: { id: targetId },
        select: { id: true },
      });
      if (!target) throw new HttpError("notFound", 404);
      const reverse = await db.friendConnection.findUnique({
        where: { requesterId_addresseeId: { requesterId: targetId, addresseeId: userId } },
      });
      if (reverse) {
        if (reverse.status === "ACCEPTED") {
          throw new HttpError("alreadyFriends", 409);
        }
        if (reverse.status === "PENDING") {
          const accepted = await db.friendConnection.update({
            where: { id: reverse.id },
            data: { status: "ACCEPTED" },
          });
          return { ok: true, connectionId: accepted.id, status: accepted.status };
        }
      }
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
