import "server-only";
import { createHash } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess } from "@/features/family-management/server";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";

const PARTICIPANT_USER_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: { select: { visibleToFamily: true } },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

const PAGE_SIZE = 50;
const MAX_SENDS_PER_MINUTE = 30;

function validId(value) { return typeof value === "string" && value.length > 0 && value.length <= 36; }
function validBody(value) { return typeof value === "string" ? value.trim() : ""; }

function safeMessage(message) {
  return { id: message.id, senderId: message.senderId, sender: message.sender,
    kind: message.kind || "text", isKeepsake: Boolean(message.isKeepsake),
    body: message.deletedAt ? null : message.body, createdAt: message.createdAt,
    editedAt: message.editedAt, deletedAt: message.deletedAt };
}

const MESSAGE_SELECT = { id: true, senderId: true, kind: true, isKeepsake: true, body: true, createdAt: true, editedAt: true, deletedAt: true,
  sender: { select: { displayName: true } } };

function threadSummary(thread, userId, preferences, lastMessage = null) {
  return { id: thread.id, kind: thread.kind, title: thread.title, createdAt: thread.createdAt,
    space: thread.space, participants: thread.participants.map((item) => ({
      userId: item.userId,
      displayName: item.user.displayName,
      avatar: resolveVisibleUserAvatar(item.user, userId),
    })),
    canSend: thread.participants.some((item) => item.userId !== userId),
    pinned: preferences.pinned, muted: preferences.muted, archived: preferences.archived,
    lastMessage: lastMessage ? safeMessage(lastMessage) : null,
    unreadCount: 0 };
}

async function accessibleThread(db, userId, threadId) {
  if (!validId(threadId)) throw new HttpError("notFound", 404);
  const thread = await db.chatThread.findFirst({ where: { id: threadId,
    participants: { some: { userId, active: true } },
    space: { memberships: { some: { userId, status: "ACTIVE" } } } },
    select: { id: true, spaceId: true, kind: true, title: true, createdAt: true,
      space: { select: { id: true, name: true, lang: true } },
      participants: { where: { active: true }, select: { userId: true, pinned: true, muted: true, archived: true,
        lastReadAt: true, lastReadMessageId: true, user: { select: PARTICIPANT_USER_SELECT } } } } });
  if (!thread) throw new HttpError("notFound", 404);
  return thread;
}

export async function listChatContacts(userId) {
  const spaces = await getPrisma().familySpace.findMany({ where: { memberships: { some: { userId, status: "ACTIVE" } } },
    select: { id: true, name: true, lang: true, memberships: { where: { status: "ACTIVE", userId: { not: userId } },
      select: { userId: true, user: { select: PARTICIPANT_USER_SELECT } }, orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "asc" } });
  return { spaces: spaces.map((space) => ({ id: space.id, name: space.name, lang: space.lang,
    members: space.memberships.map((item) => ({
      id: item.userId,
      name: item.user.displayName,
      avatar: resolveVisibleUserAvatar(item.user, userId),
    })) })) };
}

export async function listChatThreads(userId) {
  const db = getPrisma();
  const rows = await db.chatParticipant.findMany({ where: { userId, active: true,
    thread: { space: { memberships: { some: { userId, status: "ACTIVE" } } } } },
    select: { pinned: true, muted: true, archived: true, lastReadAt: true, lastReadMessageId: true,
      thread: { select: { id: true, kind: true, title: true, createdAt: true, lastMessageAt: true,
        space: { select: { id: true, name: true, lang: true } },
        participants: { where: { active: true }, select: { userId: true, user: { select: PARTICIPANT_USER_SELECT } } },
        messages: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1, select: MESSAGE_SELECT } } } } });
  const threadIds = rows.map((row) => row.thread.id);
  const unreadCandidates = threadIds.length
    ? await db.chatMessage.findMany({
        where: {
          threadId: { in: threadIds },
          deletedAt: null,
        },
        select: {
          id: true,
          threadId: true,
          senderId: true,
          createdAt: true,
        },
      })
    : [];
  const candidatesByThread = new Map();
  for (const candidate of unreadCandidates) {
    if (!candidatesByThread.has(candidate.threadId)) {
      candidatesByThread.set(candidate.threadId, []);
    }
    candidatesByThread.get(candidate.threadId).push(candidate);
  }
  const items = rows.map((row) => {
    const item = threadSummary(row.thread, userId, row, row.thread.messages[0]);
    item.unreadCount = (candidatesByThread.get(row.thread.id) || []).filter(
      (message) =>
        message.senderId !== userId &&
        (
          !row.lastReadAt ||
          message.createdAt > row.lastReadAt ||
          (
            message.createdAt.getTime() === row.lastReadAt.getTime() &&
            (!row.lastReadMessageId || message.id > row.lastReadMessageId)
          )
        )
    ).length;
    return item;
  });
  items.sort((a, b) => Number(b.pinned) - Number(a.pinned) ||
    new Date(b.lastMessage?.createdAt || b.createdAt) - new Date(a.lastMessage?.createdAt || a.createdAt));
  return { items };
}

export async function createChatThread(userId, input) {
  const spaceId = input?.spaceId;
  const kind = input?.kind;
  const memberIds = input?.memberIds;
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!validId(spaceId) || !["DIRECT", "GROUP"].includes(kind) || !Array.isArray(memberIds) ||
    memberIds.length < 1 || memberIds.length > 19 || memberIds.some((id) => !validId(id) || id === userId) ||
    new Set(memberIds).size !== memberIds.length || (kind === "DIRECT" && memberIds.length !== 1) ||
    (kind === "GROUP" && (!title || title.length > 80))) throw new HttpError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId);
    const eligible = await tx.membership.count({ where: { spaceId, userId: { in: memberIds }, status: "ACTIVE" } });
    if (eligible !== memberIds.length) throw new HttpError("notFound", 404);
    const directKey = kind === "DIRECT" ? createHash("sha256").update([spaceId, userId, memberIds[0]].sort().join(":"), "utf8").digest("hex") : null;
    if (directKey) {
      const existing = await tx.chatThread.findUnique({ where: { directKey }, select: { id: true,
        participants: { select: { userId: true, active: true } } } });
      if (existing) {
        if (existing.participants.length !== 2 || existing.participants.some((item) => !item.active)) throw new HttpError("conflict", 409);
        await tx.chatParticipant.update({ where: { threadId_userId: { threadId: existing.id, userId } }, data: { archived: false } });
        return { id: existing.id };
      }
    }
    const thread = await tx.chatThread.create({ data: { spaceId, kind,
      title: kind === "GROUP" ? title : null, directKey, createdById: userId,
      participants: { create: [userId, ...memberIds].map((id) => ({ userId: id })) } }, select: { id: true } });
    return thread;
  }, { isolationLevel: "Serializable" });
}

export async function getChatThread(userId, threadId, beforeId = null) {
  const db = getPrisma();
  const thread = await accessibleThread(db, userId, threadId);
  let before = null;
  if (beforeId !== null) {
    if (!validId(beforeId)) throw new HttpError("invalidInput");
    before = await db.chatMessage.findFirst({ where: { id: beforeId, threadId }, select: { id: true, createdAt: true } });
    if (!before) throw new HttpError("notFound", 404);
  }
  const messages = await db.chatMessage.findMany({ where: { threadId,
    ...(before ? { OR: [{ createdAt: { lt: before.createdAt } },
      { createdAt: before.createdAt, id: { lt: before.id } }] } : {}) },
    select: MESSAGE_SELECT, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE_SIZE + 1 });
  const preferences = thread.participants.find((item) => item.userId === userId);
  return { thread: threadSummary(thread, userId, preferences),
    messages: messages.slice(0, PAGE_SIZE).reverse().map(safeMessage), hasMore: messages.length > PAGE_SIZE };
}

export async function updateChatThread(userId, threadId, input) {
  const keys = Object.keys(input || {});
  if (keys.length !== 1 || !["pinned", "muted", "archived"].includes(keys[0]) || typeof input[keys[0]] !== "boolean") throw new HttpError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await accessibleThread(tx, userId, threadId);
    const changed = await tx.chatParticipant.updateMany({ where: { threadId, userId, active: true }, data: { [keys[0]]: input[keys[0]] } });
    if (changed.count !== 1) throw new HttpError("notFound", 404);
    return { id: threadId, [keys[0]]: input[keys[0]] };
  }, { isolationLevel: "Serializable" });
}

export async function markChatRead(userId, threadId, input) {
  const upToId = input?.upToId;
  if (!validId(upToId)) throw new HttpError("invalidInput");
  const db = getPrisma();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await db.$transaction(async (tx) => {
        const thread = await accessibleThread(tx, userId, threadId);
        const message = await tx.chatMessage.findFirst({ where: { id: upToId, threadId }, select: { id: true, createdAt: true } });
        if (!message) throw new HttpError("notFound", 404);
        const current = thread.participants.find((item) => item.userId === userId);
        if (current.lastReadAt && (current.lastReadAt > message.createdAt ||
          (current.lastReadAt.getTime() === message.createdAt.getTime() && current.lastReadMessageId >= message.id))) return { id: threadId, read: true };
        const changed = await tx.chatParticipant.updateMany({ where: { threadId, userId, active: true },
          data: { lastReadAt: message.createdAt, lastReadMessageId: message.id } });
        if (changed.count !== 1) throw new HttpError("notFound", 404);
        return { id: threadId, read: true };
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error?.code === "P2034" && attempt < 2) continue;
      throw error;
    }
  }
}

export async function sendChatMessage(userId, threadId, input) {
  const kind = ["text", "blessing", "thinking"].includes(input?.kind) ? input.kind : "text";
  const body = validBody(input?.body) || (kind === "blessing" ? "Sent a blessing" : kind === "thinking" ? "Thinking of you" : "");
  if (!body || body.length > 4000) throw new HttpError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const thread = await accessibleThread(tx, userId, threadId);
    if (!thread.participants.some((item) => item.userId !== userId)) throw new HttpError("conflict", 409);
    const now = new Date();
    const bucket = await tx.chatSendBucket.findUnique({ where: { userId } });
    if (bucket && now.getTime() - bucket.windowStartedAt.getTime() < 60_000 && bucket.sentCount >= MAX_SENDS_PER_MINUTE) throw new HttpError("rateLimited", 429);
    await tx.chatSendBucket.upsert({ where: { userId },
      create: { userId, sentCount: 1, windowStartedAt: now },
      update: bucket && now.getTime() - bucket.windowStartedAt.getTime() < 60_000
        ? { sentCount: { increment: 1 } } : { sentCount: 1, windowStartedAt: now } });
    const message = await tx.chatMessage.create({ data: { threadId, senderId: userId, kind, body, createdAt: now }, select: MESSAGE_SELECT });
    await tx.chatThread.update({ where: { id: threadId }, data: { lastMessageAt: now } });
    await tx.chatParticipant.update({ where: { threadId_userId: { threadId, userId } }, data: { archived: false } });
    return safeMessage(message);
  }, { isolationLevel: "Serializable" });
}

export async function editChatMessage(userId, threadId, messageId, input) {
  const body = validBody(input?.body);
  if (!validId(messageId) || !body || body.length > 4000) throw new HttpError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await accessibleThread(tx, userId, threadId);
    const changed = await tx.chatMessage.updateMany({ where: { id: messageId, threadId, senderId: userId, deletedAt: null },
      data: { body, editedAt: new Date() } });
    if (changed.count !== 1) throw new HttpError("notFound", 404);
    return { id: messageId, body };
  }, { isolationLevel: "Serializable" });
}

export async function deleteChatMessage(userId, threadId, messageId) {
  if (!validId(messageId)) throw new HttpError("invalidInput");
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    await accessibleThread(tx, userId, threadId);
    const changed = await tx.chatMessage.updateMany({ where: { id: messageId, threadId, senderId: userId, deletedAt: null },
      data: { body: null, deletedAt: new Date() } });
    if (changed.count !== 1) throw new HttpError("notFound", 404);
    return { id: messageId, deleted: true };
  }, { isolationLevel: "Serializable" });
}

export async function toggleMessageKeepsake(userId, threadId, messageId) {
  const db = getPrisma();

  const participant = await db.chatParticipant.findUnique({
    where: { threadId_userId: { threadId, userId } },
  });
  if (!participant || !participant.active) throw new HttpError("forbidden", 403);

  const msg = await db.chatMessage.findFirst({ where: { id: messageId, threadId } });
  if (!msg) throw new HttpError("notFound", 404);

  const updated = await db.chatMessage.update({
    where: { id: msg.id },
    data: { isKeepsake: !msg.isKeepsake },
    select: { id: true, isKeepsake: true },
  });

  return { message: updated };
}
