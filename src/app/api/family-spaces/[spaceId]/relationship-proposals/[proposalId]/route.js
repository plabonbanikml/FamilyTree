import { reviewRelationshipProposal } from "@/features/family-tree/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function PATCH(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, proposalId } = await params;
    const { decision } = await readJson(request);
    return reviewRelationshipProposal(userId, spaceId, proposalId, decision);
  });
}
