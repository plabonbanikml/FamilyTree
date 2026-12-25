import "server-only";
import { HttpError } from "@/lib/httpError";

export async function validateCoOrganizers(db, spaceId, organizerId, input) {
  if (!Array.isArray(input)) throw new HttpError("invalidCoOrganizer", 400);
  const ids = [...new Set(input.map((id) => String(id || "").trim()))];
  if (ids.some((id) => !id || id === organizerId)) {
    throw new HttpError("invalidCoOrganizer", 400);
  }
  if (ids.length) {
    const count = await db.membership.count({
      where: { spaceId, userId: { in: ids }, status: "ACTIVE" },
    });
    if (count !== ids.length) throw new HttpError("invalidCoOrganizer", 400);
  }
  return ids;
}
