import "server-only";
import { createHmac } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { createFamilyNotifications } from "@/features/notifications/server/inbox";

const STALE_PEER_MS = 45_000;
const STALE_SIGNAL_MS = 2 * 60_000;
const MAX_SIGNAL_PAYLOAD_BYTES = 32_000;
const ALLOWED_SIGNAL_KINDS = new Set(["offer", "answer", "ice", "bye"]);

function validId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 36;
}

function splitUrls(raw) {
  return String(raw || "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^(stun|stuns|turn|turns):/i.test(part));
}

export function getSelfHostedIceConfig(userId = "anon") {
  const stunUrls = splitUrls(process.env.WEBRTC_STUN_URLS);
  const turnUrls = splitUrls(process.env.WEBRTC_TURN_URLS);
  const secret = String(process.env.WEBRTC_TURN_SHARED_SECRET || "").trim();
  const ttlRaw = Number(process.env.WEBRTC_TURN_TTL_SECONDS || 3600);
  const ttl = Number.isFinite(ttlRaw) ? Math.min(86_400, Math.max(60, Math.floor(ttlRaw))) : 3600;

  const iceServers = [];
  if (stunUrls.length > 0) {
    iceServers.push({ urls: stunUrls });
  }
  const turnConfigured = turnUrls.length > 0 && secret.length >= 16;
  if (turnConfigured) {
    const expiry = Math.floor(Date.now() / 1000) + ttl;
    const username = `${expiry}:${userId}`;
    const credential = createHmac("sha1", secret).update(username).digest("base64");
    iceServers.push({ urls: turnUrls, username, credential });
  }

  return {
    iceServers,
    iceStatus: {
      stunConfigured: stunUrls.length > 0,
      turnConfigured,
      ttlSeconds: turnConfigured ? ttl : null,
    },
  };
}

async function assertRoomMember(db, userId, roomId) {
  if (!validId(roomId)) throw new HttpError("notFound", 404);
  const room = await db.chatThread.findFirst({
    where: {
      id: roomId,
      kind: "ROOM",
      participants: { some: { userId, active: true } },
      space: { memberships: { some: { userId, status: "ACTIVE" } } },
    },
    select: {
      id: true,
      spaceId: true,
      title: true,
      roomMode: true,
      participants: {
        where: { active: true },
        select: { userId: true },
      },
    },
  });
  if (!room) throw new HttpError("notFound", 404);
  return room;
}

async function pruneStaleState(tx, threadId, now) {
  const peerCutoff = new Date(now.getTime() - STALE_PEER_MS);
  const signalCutoff = new Date(now.getTime() - STALE_SIGNAL_MS);
  await tx.rtcRoomPeer.deleteMany({
    where: { threadId, lastSeenAt: { lt: peerCutoff } },
  });
  await tx.rtcSignal.deleteMany({
    where: { threadId, createdAt: { lt: signalCutoff } },
  });
}

async function listActivePeers(tx, threadId) {
  const rows = await tx.rtcRoomPeer.findMany({
    where: { threadId },
    orderBy: { joinedAt: "asc" },
    select: {
      userId: true,
      audioEnabled: true,
      videoEnabled: true,
      joinedAt: true,
      lastSeenAt: true,
      user: { select: { displayName: true } },
    },
  });
  return rows.map((row) => ({
    userId: row.userId,
    name: row.user?.displayName || "Family member",
    audioEnabled: Boolean(row.audioEnabled),
    videoEnabled: Boolean(row.videoEnabled),
    joinedAt: row.joinedAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
  }));
}

export async function joinRoomCall(userId, roomId, { audioEnabled = true, videoEnabled = false } = {}) {
  const db = getPrisma();
  const now = new Date();
  const ice = getSelfHostedIceConfig(userId);
  const result = await db.$transaction(async (tx) => {
    const room = await assertRoomMember(tx, userId, roomId);
    await pruneStaleState(tx, roomId, now);

    const existingActivePeers = await tx.rtcRoomPeer.count({
      where: { threadId: roomId, userId: { not: userId } },
    });

    await tx.rtcRoomPeer.upsert({
      where: { threadId_userId: { threadId: roomId, userId } },
      create: {
        threadId: roomId,
        userId,
        audioEnabled: Boolean(audioEnabled),
        videoEnabled: Boolean(videoEnabled),
        joinedAt: now,
        lastSeenAt: now,
      },
      update: {
        audioEnabled: Boolean(audioEnabled),
        videoEnabled: Boolean(videoEnabled),
        lastSeenAt: now,
      },
    });

    if (existingActivePeers === 0) {
      const otherIds = room.participants
        .map((p) => p.userId)
        .filter((id) => id !== userId);
      if (otherIds.length > 0) {
        await createFamilyNotifications(tx, {
          recipientIds: otherIds,
          spaceId: room.spaceId,
          kind: "ROOM_CALL_STARTED",
          subjectId: room.id,
          actionRequired: false,
        });
      }
    }

    const peers = await listActivePeers(tx, roomId);
    return { roomId: room.id, peers };
  });

  return { ...result, ...ice };
}

export async function heartbeatRoomCall(userId, roomId, { audioEnabled, videoEnabled } = {}) {
  const db = getPrisma();
  const now = new Date();
  return db.$transaction(async (tx) => {
    await assertRoomMember(tx, userId, roomId);
    const data = { lastSeenAt: now };
    if (typeof audioEnabled === "boolean") data.audioEnabled = audioEnabled;
    if (typeof videoEnabled === "boolean") data.videoEnabled = videoEnabled;
    await tx.rtcRoomPeer.upsert({
      where: { threadId_userId: { threadId: roomId, userId } },
      create: {
        threadId: roomId,
        userId,
        audioEnabled: typeof audioEnabled === "boolean" ? audioEnabled : true,
        videoEnabled: typeof videoEnabled === "boolean" ? videoEnabled : false,
        joinedAt: now,
        lastSeenAt: now,
      },
      update: data,
    });
    return { ok: true, lastSeenAt: now.toISOString() };
  });
}

export async function pollRoomCall(userId, roomId) {
  const db = getPrisma();
  const now = new Date();
  const ice = getSelfHostedIceConfig(userId);
  const result = await db.$transaction(async (tx) => {
    await assertRoomMember(tx, userId, roomId);
    await pruneStaleState(tx, roomId, now);

    const pending = await tx.rtcSignal.findMany({
      where: { threadId: roomId, toUserId: userId, consumedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 100,
      select: {
        id: true,
        fromUserId: true,
        kind: true,
        payloadJson: true,
        createdAt: true,
      },
    });

    if (pending.length > 0) {
      await tx.rtcSignal.updateMany({
        where: { id: { in: pending.map((row) => row.id) } },
        data: { consumedAt: now },
      });
    }

    const peers = await listActivePeers(tx, roomId);
    return {
      peers,
      signals: pending.map((row) => ({
        id: row.id,
        fromUserId: row.fromUserId,
        kind: row.kind,
        payload: row.payloadJson,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  });

  return { ...result, ...ice };
}

export async function sendRoomSignal(userId, roomId, { toUserId, kind, payload } = {}) {
  const cleanKind = String(kind || "").trim().toLowerCase();
  if (!validId(toUserId) || toUserId === userId || !ALLOWED_SIGNAL_KINDS.has(cleanKind)) {
    throw new HttpError("invalidInput", 400);
  }
  if (!payload || typeof payload !== "object") {
    throw new HttpError("invalidInput", 400);
  }
  const serialized = JSON.stringify(payload);
  if (serialized.length > MAX_SIGNAL_PAYLOAD_BYTES) {
    throw new HttpError("payloadTooLarge", 413);
  }

  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const room = await assertRoomMember(tx, userId, roomId);
    const targetAllowed = room.participants.some((p) => p.userId === toUserId);
    if (!targetAllowed) throw new HttpError("notFound", 404);

    const created = await tx.rtcSignal.create({
      data: {
        threadId: roomId,
        fromUserId: userId,
        toUserId,
        kind: cleanKind,
        payloadJson: payload,
      },
      select: { id: true, createdAt: true },
    });
    return { ok: true, id: created.id, createdAt: created.createdAt.toISOString() };
  });
}

export async function leaveRoomCall(userId, roomId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertRoomMember(tx, userId, roomId);
    await tx.rtcRoomPeer.deleteMany({
      where: { threadId: roomId, userId },
    });
    await tx.rtcSignal.deleteMany({
      where: {
        threadId: roomId,
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
    });
    const peers = await listActivePeers(tx, roomId);
    return { ok: true, peers };
  });
}
