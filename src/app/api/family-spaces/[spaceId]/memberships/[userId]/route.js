import { reviewMembership } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function PATCH(request, { params }) {
  return protectedJson(async (actorId) => {
    const { spaceId, userId } = await params;
    const { decision } = await readJson(request);
    return reviewMembership(actorId, spaceId, userId, decision);
  });
}
