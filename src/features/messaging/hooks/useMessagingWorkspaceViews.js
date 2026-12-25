"use client";

import { useMemo } from "react";
import { filterSidebarThreads, listWorkspaceContacts, mapRoomThreads } from "@/features/messaging/utils/workspace";

export function useMessagingWorkspaceViews({
  threads,
  roomsMeta,
  activeThread,
  activeMessages,
  spaces,
  listFilter,
  peopleQuery,
  sessionUserId,
  showKeepsakesOnly,
}) {
  const roomThreads = useMemo(() => mapRoomThreads(threads, roomsMeta), [threads, roomsMeta]);
  const groupThreads = useMemo(() => threads.filter((item) => item.kind === "GROUP"), [threads]);
  const sidebarThreads = useMemo(
    () => filterSidebarThreads(threads, { listFilter, peopleQuery, sessionUserId }),
    [threads, listFilter, peopleQuery, sessionUserId]
  );
  const activeRoom = useMemo(() => {
    if (!activeThread || activeThread.kind !== "ROOM") return null;
    return roomThreads.find((room) => room.id === activeThread.id) || null;
  }, [activeThread, roomThreads]);
  const keepsakeCount = useMemo(
    () => activeMessages.filter((message) => message.isKeepsake && !message.deletedAt).length,
    [activeMessages]
  );
  const shownMessages = useMemo(
    () => showKeepsakesOnly
      ? activeMessages.filter((message) => message.isKeepsake && !message.deletedAt)
      : activeMessages,
    [activeMessages, showKeepsakesOnly]
  );
  const allContacts = useMemo(() => listWorkspaceContacts(spaces), [spaces]);

  return { roomThreads, groupThreads, sidebarThreads, activeRoom, keepsakeCount, shownMessages, allContacts };
}
