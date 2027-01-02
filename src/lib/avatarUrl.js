export function buildUserAvatarUrl(userId, updatedAt = null) {
  if (!userId || typeof userId !== "string") return null;
  const base = `/api/profile/images/avatar?userId=${encodeURIComponent(userId)}`;
  if (!updatedAt) return base;
  const ts =
    updatedAt instanceof Date
      ? updatedAt.getTime()
      : typeof updatedAt === "number"
        ? updatedAt
        : new Date(updatedAt).getTime();
  return Number.isFinite(ts) ? `${base}&v=${ts}` : base;
}

export function resolveVisibleUserAvatar(user, viewerId = null) {
  if (!user || typeof user !== "object") return null;
  const targetId = user.id || null;
  const isSelf = Boolean(viewerId && targetId && targetId === viewerId);
  const isVisible = isSelf || Boolean(user.profile?.visibleToFamily);
  if (!isVisible) return null;

  const avatarImg = Array.isArray(user.profileImages)
    ? user.profileImages.find((item) => String(item?.kind || "").toLowerCase() === "avatar")
    : null;
  if (avatarImg && targetId) {
    return buildUserAvatarUrl(targetId, avatarImg.updatedAt);
  }
  const rawImage = typeof user.image === "string" ? user.image.trim() : "";
  return rawImage || null;
}
