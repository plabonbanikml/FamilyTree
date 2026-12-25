export function threadDisplayName(thread, currentUserId, fallback) {
  if (!thread) return fallback;
  if (thread.kind === "DIRECT") {
    const other = (thread.participants || []).find(
      (p) => p.userId !== currentUserId
    );
    return other?.displayName || thread.title || fallback;
  }
  return thread.title || fallback;
}
