import { listSpaceMemberships } from "@/features/family-management/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => listSpaceMemberships(userId, (await params).spaceId));
}
