import { threadDisplayName } from "@/features/messaging/utils/threads";

export function mapRoomThreads(threads, roomsMeta) {
  const roomMetaMap = new Map(roomsMeta.map((room) => [room.id, room]));
  return threads
    .filter((item) => item.kind === "ROOM")
    .map((item) => ({
      ...item,
      roomMode: roomMetaMap.get(item.id)?.roomMode || "voice",
      roomMediaUrl: roomMetaMap.get(item.id)?.roomMediaUrl || null,
      activeParticipants: roomMetaMap.get(item.id)?.activeParticipants ||
        (item.participants || []).map((person) => ({
          userId: person.userId,
          name: person.displayName,
        })),
    }));
}

export function filterSidebarThreads(threads, { listFilter, peopleQuery, sessionUserId }) {
  const query = peopleQuery.trim().toLowerCase();
  return threads.filter((item) => {
    if (item.kind === "ROOM") return false;
    if (listFilter === "direct" && item.kind !== "DIRECT") return false;
    if (listFilter === "groups" && item.kind !== "GROUP") return false;
    if (listFilter === "unread" && !(item.unreadCount > 0)) return false;
    if (!query) return true;
    const name = threadDisplayName(item, sessionUserId, "");
    return `${name} ${item.space?.name || ""}`.toLowerCase().includes(query);
  });
}

export function listWorkspaceContacts(spaces) {
  return spaces.flatMap((space) =>
    (space.members || []).map((member) => ({
      ...member,
      spaceId: space.id,
      spaceName: space.name,
    }))
  );
}
