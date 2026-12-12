import { reviewPersonClaim } from "@/features/family-tree/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function PATCH(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, claimId } = await params;
    const { decision } = await readJson(request);
    return reviewPersonClaim(userId, spaceId, claimId, decision);
  });
}
