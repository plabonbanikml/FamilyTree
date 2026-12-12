import "server-only";

// Called in the same transaction that removes family access. Old chats remain
// visible to remaining participants, but a later rejoin cannot reopen them.
export async function closeMessagingAccess(tx, spaceId, userId) {
  const direct = await tx.chatParticipant.findMany({ where: { userId, active: true,
    thread: { spaceId, kind: "DIRECT" } }, select: { threadId: true } });
  if (direct.length) await tx.chatThread.updateMany({ where: { spaceId, id: { in: direct.map((item) => item.threadId) } }, data: { directKey: null } });
  await tx.chatParticipant.updateMany({ where: { userId, active: true, thread: { spaceId } },
    data: { active: false, leftAt: new Date(), archived: true } });
}
