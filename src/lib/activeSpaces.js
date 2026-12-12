import "server-only";

export async function getActiveSpaceIds(db, userId) {
  const rows = await db.membership.findMany({
    where: { userId, status: "ACTIVE" },
    select: { spaceId: true },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((r) => r.spaceId);
}
