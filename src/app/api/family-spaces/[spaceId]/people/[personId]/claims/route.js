import { requestPersonClaim } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function POST(_request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, personId } = await params;
    return requestPersonClaim(userId, spaceId, personId);
  });
}
