import "server-only";

export async function getActiveSpaceIds(db, userId) {
  const rows = await db.membership.findMany({
    where: { userId, status: "ACTIVE" },
    select: { spaceId: true },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((r) => r.spaceId);
}

export async function isActiveSpaceMember(db, spaceId, userId) {
  if (!spaceId || !userId) return false;
  const membership = await db.membership.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
    select: { status: true },
  });
  return membership?.status === "ACTIVE";
}
